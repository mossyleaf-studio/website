<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Application\Sales\SettleStaleOrders\SettleStaleOrdersHandler;
use App\Domain\Sales\OrderStatus;
use App\Tests\Functional\Content\OpensTheShop;
use App\Tests\Support\FakeSumUp;
use App\Tests\Support\Json;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class SandboxAccountTest extends WebTestCase
{
    use ClockSensitiveTrait;
    use OpensTheShop;
    use ShopsOnline;

    private const array LIVE = ['SUMUP_API_KEY', 'SUMUP_MERCHANT_CODE'];
    private const array SANDBOX = ['SUMUP_SANDBOX_API_KEY', 'SUMUP_SANDBOX_MERCHANT_CODE'];

    /** @var array<string, mixed> */
    private array $saved = [];

    protected function setUp(): void
    {
        foreach ([...self::LIVE, ...self::SANDBOX] as $name) {
            $this->saved[$name] = $_ENV[$name] ?? null;
        }
    }

    protected function tearDown(): void
    {
        foreach ($this->saved as $name => $value) {
            if (\is_string($value)) {
                $_ENV[$name] = $_SERVER[$name] = $value;
            }
        }
        self::forgetCheckouts();
        parent::tearDown();
    }

    /** @return iterable<string, array{bool, string}> */
    public static function orders(): iterable
    {
        yield 'a preview order' => [true, FakeSumUp::SANDBOX];
        yield 'a public order' => [false, FakeSumUp::LIVE];
    }

    #[DataProvider('orders')]
    public function testTheWebhookAsksTheAccountThatOpenedTheCheckout(bool $preview, string $account): void
    {
        $client = self::stockedClient();
        $placed = self::placeWithoutRequest($preview);
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);

        $client->request('POST', '/webhooks/sumup', server: ['CONTENT_TYPE' => 'application/json'], content: (string) json_encode(['event_type' => 'CHECKOUT_STATUS_CHANGED', 'id' => $placed['paymentId']]));

        self::assertSame(['POST '.$account, 'GET '.$account], self::sumUp()->calls());
        self::assertSame(OrderStatus::Paid, self::order($placed['token'], fresh: true)->status());
    }

    #[DataProvider('orders')]
    public function testSettlingAsksTheAccountThatOpenedTheCheckout(bool $preview, string $account): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockedClient();
        $placed = self::placeWithoutRequest($preview);
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);
        $clock->sleep(36 * 60);

        self::getContainer()->get(SettleStaleOrdersHandler::class)();

        self::assertSame(['POST '.$account, 'GET '.$account], self::sumUp()->calls());
        self::assertSame(OrderStatus::Paid, self::order($placed['token'], fresh: true)->status());
    }

    public function testWithoutTheSandboxThePreviewHasNoCheckoutAndThePublicShopWorks(): void
    {
        $client = self::stockedClient();
        self::openTheShop($client);
        self::unset(self::SANDBOX);

        $client->jsonRequest('POST', '/beta/api/shop/en/orders', self::form());
        self::assertResponseStatusCodeSame(404);
        $client->request('GET', '/beta/en/checkout');
        self::assertResponseStatusCodeSame(404);
        $cart = Json::array(Json::decode($client->request('GET', '/beta/en/cart')->filter('#site-content')->text()), 'data');
        self::assertSame([null, true], [$cart['checkoutUrl'], $cart['sandboxMissing']]);
        self::assertSame([], self::sumUp()->calls());

        $client->jsonRequest('POST', '/api/shop/en/orders', self::form(), ['REMOTE_ADDR' => '203.0.113.50']);
        self::assertResponseStatusCodeSame(201);
        self::assertSame(['POST '.FakeSumUp::LIVE], self::sumUp()->calls());
    }

    public function testWithOnlyTheSandboxThePreviewWorksAndThePublicShopHasNoCheckout(): void
    {
        $client = self::stockedClient();
        self::openTheShop($client);
        self::unset(self::LIVE);

        $client->jsonRequest('POST', '/api/shop/en/orders', self::form());
        self::assertResponseStatusCodeSame(404);
        $client->request('GET', '/en/checkout');
        self::assertResponseStatusCodeSame(404);
        $cart = Json::array(Json::decode($client->request('GET', '/en/cart')->filter('#site-content')->text()), 'data');
        self::assertNull($cart['checkoutUrl']);
        self::assertArrayNotHasKey('sandboxMissing', $cart);

        self::placeThroughTheShop($client);
        self::assertSame(['POST '.FakeSumUp::SANDBOX], self::sumUp()->calls());
    }

    /** @param list<string> $names */
    private static function unset(array $names): void
    {
        foreach ($names as $name) {
            $_ENV[$name] = $_SERVER[$name] = '';
        }
    }
}
