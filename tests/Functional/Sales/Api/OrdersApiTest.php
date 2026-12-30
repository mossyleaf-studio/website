<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales\Api;

use App\Sales\Application\CartLine;
use App\Sales\Application\ConfirmPayment\ConfirmPayment;
use App\Sales\Application\ConfirmPayment\ConfirmPaymentHandler;
use App\Sales\Application\PlaceOrder\PlaceOrder;
use App\Sales\Application\PlaceOrder\PlaceOrderHandler;
use App\Sales\Domain\Delivery;
use App\Shared\Domain\Locale;
use App\Tests\Functional\Sales\ShopsOnline;
use App\Tests\Support\FakeSumUp;
use App\Tests\Support\Json;
use Doctrine\Bundle\DoctrineBundle\DataCollector\DoctrineDataCollector;
use Doctrine\ORM\EntityManagerInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;
use Symfony\Component\HttpKernel\Profiler\Profile;

final class OrdersApiTest extends WebTestCase
{
    use ClockSensitiveTrait;
    use ShopsOnline;

    private const string UNKNOWN = '01JD3K7Q0000000000000000F0';

    protected function tearDown(): void
    {
        self::forgetCheckouts();
        parent::tearDown();
    }

    public function testTheListAnswersEveryOrderNewestFirstWithItsBusinessValues(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $first = self::placeThroughTheShop($client);
        $clock->sleep(120);
        self::pay($first);
        $clock->sleep(60);
        $second = self::placeThroughTheShop($client, ['lines' => [['sku' => 'PRI-FOX-A4', 'quantity' => 1]], 'expectedTotal' => 2150], 'en');

        $orders = self::orders($client);

        self::assertSame([$second['reference'], $first['reference']], array_column($orders, 'reference'));
        $order = Json::array($orders, 1);
        self::assertMatchesRegularExpression('/^TFAKE[0-9A-F]{8}$/', Json::string($order, 'transactionCode'));
        self::assertSame(['paid', true, 'fr', 'FR', 'france', 'lou@example.test', null], [$order['status'], $order['test'], $order['locale'], $order['country'], $order['zone'], $order['email'], $order['trackingNumber']]);
        self::assertSame([600, 650, 1250, 2], [$order['goods'], $order['shipping'], $order['total'], $order['units']]);
        self::assertSame([['STI-MOTH', 300, 2, 600]], array_map(static fn (mixed $line): array => [Json::string($line, 'sku'), Json::int($line, 'unitPrice'), Json::int($line, 'quantity'), Json::int($line, 'lineTotal')], Json::array($order, 'lines')));
        self::assertSame([(string) self::order($first['token'])->id(), self::date('2026-11-20 10:35:00'), self::date('2026-11-20 10:02:00'), '/beta/fr/order/'.$first['token']], [$order['id'], $order['expiresAt'], $order['paidAt'], $order['statusUrl']]);
        self::assertSame(['pending', '/beta/en/order/'.$second['token']], [Json::string($orders, 0, 'status'), Json::string($orders, 0, 'statusUrl')]);
    }

    public function testTheListRunsTheSameQueriesWhateverTheNumberOfOrders(): void
    {
        $client = self::stockedClient();
        self::assertSame([], self::orders($client));
        self::placeThroughTheShop($client, ['lines' => [['sku' => 'STI-MOTH', 'quantity' => 1]], 'expectedTotal' => 950]);
        $one = self::queriesOfTheList($client);
        self::placeThroughTheShop($client, ['lines' => [['sku' => 'STI-MOTH', 'quantity' => 1], ['sku' => 'PRI-FOX-A4', 'quantity' => 1]], 'expectedTotal' => 2450]);
        self::placeThroughTheShop($client, ['lines' => [['sku' => 'STI-MOTH', 'quantity' => 1]], 'expectedTotal' => 950]);

        self::assertSame($one, self::queriesOfTheList($client));
        $orders = self::orders($client);
        self::assertCount(3, $orders);
        self::assertSame(['STI-MOTH', 'PRI-FOX-A4'], array_column(Json::array($orders, 1, 'lines'), 'sku'));
        self::assertSame(2, Json::int($orders, 1, 'units'));
    }

    public function testARealOrderLinksToThePublicStatusPage(): void
    {
        $client = self::stockedClient();
        $token = self::placeRealOrder();

        self::assertSame([false, '/en/order/'.$token], [Json::at(self::orders($client), 0, 'test'), Json::string(self::orders($client), 0, 'statusUrl')]);
    }

    public function testTheListSettlesTheStaleCheckoutsFirst(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $stale = self::placeThroughTheShop($client, ['lines' => [['sku' => 'STI-MOTH', 'quantity' => 1]], 'expectedTotal' => 950]);
        $paidLate = self::placeThroughTheShop($client, ['lines' => [['sku' => 'STI-MOTH', 'quantity' => 1]], 'expectedTotal' => 950]);
        self::sumUp()->settle($paidLate['paymentId'], FakeSumUp::PAID);
        $clock->sleep(36 * 60);

        $orders = self::orders($client);

        self::assertSame([$paidLate['reference'] => 'paid', $stale['reference'] => 'expired'], array_column($orders, 'status', 'reference'));
    }

    public function testAPaidOrderShipsAndIsAnsweredAsTheListGivesIt(): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        self::pay($placed);

        $client->jsonRequest('POST', self::url($placed, '/shipment'), ['trackingNumber' => ' LA123456789FR ']);

        self::assertResponseIsSuccessful();
        self::assertEmailCount(1);
        self::assertEmailHeaderSame(self::getMailerMessage() ?? throw new \LogicException('No mail'), 'Subject', '[TEST] Votre commande '.$placed['reference'].' est en route');
        $shipped = self::answer($client);
        self::assertSame(['shipped', 'LA123456789FR'], [$shipped['status'], $shipped['trackingNumber']]);
        self::assertNotNull($shipped['shippedAt']);
        self::assertSame([$shipped], self::orders($client));
    }

    /** @return iterable<string, array{string}> */
    public static function refusedTrackingNumbers(): iterable
    {
        yield 'a line break' => ["LA123\nBcc: victim@example.test"];
    }

    #[DataProvider('refusedTrackingNumbers')]
    public function testARefusedTrackingNumberShipsNothing(string $trackingNumber): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        self::pay($placed);

        $client->jsonRequest('POST', self::url($placed, '/shipment'), ['trackingNumber' => $trackingNumber]);

        self::assertResponseStatusCodeSame(422);
        self::assertSame(['trackingNumber'], array_column(Json::array(self::answer($client), 'violations'), 'propertyPath'));
        self::assertSame('paid', Json::string(self::orders($client), 0, 'status'));
    }

    public function testARefusedMoveAnswers422WithItsCode(): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);

        foreach (['/shipment', '/cancellation'] as $move) {
            $client->jsonRequest('POST', self::url($placed, $move), ['trackingNumber' => 'LA1']);

            self::assertResponseStatusCodeSame(422, $move);
            self::assertResponseHeaderSame('Content-Type', 'application/problem+json');
            self::assertSame('sales.order_move_refused', Json::string(self::answer($client), 'code'));
        }
    }

    public function testThePaymentCheckPaysAnOrderTheSiteMissed(): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::FAILED);
        self::getContainer()->get(ConfirmPaymentHandler::class)(new ConfirmPayment($placed['paymentId']));
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);

        $client->jsonRequest('POST', self::url($placed, '/payment-check'));

        self::assertResponseIsSuccessful();
        self::assertSame('paid', self::answer($client)['status']);
    }

    public function testThePaymentCheckAnswers503WhenSumUpIsDown(): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        self::sumUp()->goDown();

        $client->jsonRequest('POST', self::url($placed, '/payment-check'));

        self::assertResponseStatusCodeSame(503);
        self::assertSame('sales.payment_unavailable', Json::string(self::answer($client), 'code'));
    }

    public function testATestOrderIsDeletedOnceItsCheckoutClosedAndARealOneRefused(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        $real = self::placeRealOrder();

        $client->jsonRequest('DELETE', '/api/admin/orders/'.self::order($real)->id());

        self::assertResponseStatusCodeSame(422);
        self::assertSame('sales.not_a_test_order', Json::string(self::answer($client), 'code'));

        $client->jsonRequest('DELETE', self::url($placed, ''));

        self::assertResponseStatusCodeSame(422);
        self::assertResponseHeaderSame('Content-Type', 'application/problem+json');
        self::assertSame('sales.checkout_still_open', Json::string(self::answer($client), 'code'));

        $clock->sleep(30 * 60);
        $client->jsonRequest('DELETE', self::url($placed, ''));

        self::assertResponseStatusCodeSame(204);
        self::assertSame([self::order($real)->reference()], array_column(self::orders($client), 'reference'));
    }

    public function testAnUnknownOrderIsNotFound(): void
    {
        $client = self::signedInClient();

        foreach ([['POST', '/shipment'], ['POST', '/cancellation'], ['POST', '/payment-check'], ['DELETE', '']] as [$method, $path]) {
            $client->jsonRequest($method, '/api/admin/orders/'.self::UNKNOWN.$path, ['trackingNumber' => null]);

            self::assertResponseStatusCodeSame(404, $method.$path);
            self::assertSame('shared.not_found', Json::string(self::answer($client), 'code'));
        }
    }

    /** @return iterable<string, array{string}> */
    public static function ordersPages(): iterable
    {
        yield 'the landing' => ['/admin'];
        yield 'one order' => ['/admin/orders/'.self::UNKNOWN];
    }

    #[DataProvider('ordersPages')]
    public function testTheAdminOpensOnTheOrders(string $page): void
    {
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);

        $crawler = $client->request('GET', $page);

        self::assertResponseIsSuccessful();
        $preloaded = Json::decode($crawler->filter('#app-preload')->text());
        self::assertSame(['/api/admin/publication', '/api/admin/shop/readiness', '/api/admin/orders'], array_keys($preloaded));
        self::assertSame([$placed['reference']], array_column(Json::array($preloaded, '/api/admin/orders'), 'reference'));
        $cacheControl = (string) $client->getResponse()->headers->get('Cache-Control');
        self::assertStringContainsString('no-store', $cacheControl);
        self::assertStringContainsString('private', $cacheControl);
    }

    public function testTheTextsPageStillPreloadsTheTexts(): void
    {
        $client = self::signedInClient();

        $crawler = $client->request('GET', '/admin/texts');

        self::assertSame(['/api/admin/publication', '/api/admin/shop/readiness', '/api/admin/texts'], array_keys(Json::decode($crawler->filter('#app-preload')->text())));
        self::assertStringContainsString('no-store', (string) $client->getResponse()->headers->get('Cache-Control'));
    }

    /** @return list<array<mixed>> */
    private static function orders(KernelBrowser $client): array
    {
        $client->jsonRequest('GET', '/api/admin/orders');
        self::assertResponseIsSuccessful();

        return array_values(array_map(static fn (mixed $order): array => \is_array($order) ? $order : [], self::answer($client)));
    }

    private static function queriesOfTheList(KernelBrowser $client): int
    {
        self::getContainer()->get(EntityManagerInterface::class)->clear();
        $client->enableProfiler();
        self::orders($client);
        $profile = $client->getProfile();
        self::assertInstanceOf(Profile::class, $profile);
        $database = $profile->getCollector('db');
        self::assertInstanceOf(DoctrineDataCollector::class, $database);

        return $database->getQueryCount();
    }

    /** @param array{token: string, paymentId: string} $placed */
    private static function pay(array $placed): void
    {
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);
        self::getContainer()->get(ConfirmPaymentHandler::class)(new ConfirmPayment($placed['paymentId']));
    }

    /** @param array{token: string} $placed */
    private static function url(array $placed, string $path): string
    {
        return '/api/admin/orders/'.self::order($placed['token'])->id().$path;
    }

    private static function placeRealOrder(): string
    {
        return self::getContainer()->get(PlaceOrderHandler::class)(new PlaceOrder([new CartLine('STI-MOTH', 1)], 'FR', new Delivery(...self::CUSTOMER, region: null), Locale::En, false, 950))->token;
    }

    private static function date(string $date): string
    {
        return new \DateTimeImmutable($date)->format(\DATE_ATOM);
    }
}
