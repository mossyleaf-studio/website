<?php

declare(strict_types=1);

namespace App\Tests\Functional\Api;

use App\Tests\Functional\Sales\ShopsOnline;
use App\Tests\Support\Json;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Filesystem\Filesystem;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

final class ShopReservationApiTest extends WebTestCase
{
    use ShopsOnline;

    private const string URL = '/beta/api/shop/en/reservation';
    private const string CART = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    protected function tearDown(): void
    {
        self::forgetCheckouts();
        new Filesystem()->remove(\dirname(__DIR__, 3).'/var/share/test');
        parent::tearDown();
    }

    public function testItAnswersWhatIsReservedTheIssuesAndTheSecondsLeftWithoutACookie(): void
    {
        $client = self::stockedClient();

        $client->jsonRequest('POST', self::URL, ['cart' => self::CART, 'lines' => [['sku' => 'STI-MOTH', 'quantity' => 5], ['sku' => 'NOPE', 'quantity' => 1]]], ['REMOTE_ADDR' => '203.0.113.60']);

        self::assertResponseIsSuccessful();
        self::assertResponseNotHasHeader('Set-Cookie');
        $answer = self::answer($client);
        self::assertSame([['sku' => 'STI-MOTH', 'quantity' => 3]], $answer['lines']);
        self::assertSame([['reduced', 'STI-MOTH'], ['removed', 'NOPE']], array_map(static fn (mixed $issue): array => [Json::string($issue, 'type'), Json::string($issue, 'sku')], Json::array($answer, 'issues')));
        self::assertSame(3600, $answer['expiresIn']);
    }

    public function testAMalformedCartIdOrLineIsRefused(): void
    {
        $client = self::stockedClient();

        foreach ([['cart' => 'ABC', 'lines' => []], ['cart' => self::CART, 'lines' => [['sku' => '', 'quantity' => 1]]], ['lines' => []]] as $body) {
            $client->jsonRequest('POST', self::URL, $body);

            self::assertResponseStatusCodeSame(422);
        }
    }

    public function testTheSixtyFirstRequestOfAMinuteIsRefusedAndChangesNothing(): void
    {
        $client = self::untouchedClient();
        self::limiter('reservation')->create('203.0.113.61')->consume(60);

        $client->jsonRequest('POST', self::URL, ['cart' => self::CART, 'lines' => [['sku' => 'STI-MOTH', 'quantity' => 1]]], ['REMOTE_ADDR' => '203.0.113.61']);

        self::assertResponseStatusCodeSame(429);
        self::assertSame('problem.too_many_requests', Json::string(self::answer($client), 'code'));
        self::assertGreaterThan(0, (int) $client->getResponse()->headers->get('Retry-After'));
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH', true));
    }

    public function testPassingThreeHundredNewlyReservedUnitsAnHourIsRefusedAndEmptyingTheCartStillWorks(): void
    {
        $client = self::untouchedClient();
        self::limiter('reserved_units')->create('203.0.113.62')->consume(299);

        $client->jsonRequest('POST', self::URL, ['cart' => self::CART, 'lines' => [['sku' => 'STI-MOTH', 'quantity' => 2]]], ['REMOTE_ADDR' => '203.0.113.62']);

        self::assertResponseStatusCodeSame(429);
        self::assertSame('problem.too_many_requests', Json::string(self::answer($client), 'code'));
        self::assertGreaterThan(0, (int) $client->getResponse()->headers->get('Retry-After'));
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH', true));

        $client->jsonRequest('POST', self::URL, ['cart' => self::CART, 'lines' => []], ['REMOTE_ADDR' => '203.0.113.62']);

        self::assertResponseIsSuccessful();
    }

    private static function untouchedClient(): KernelBrowser
    {
        self::stockTheShop();
        self::ensureKernelShutdown();

        return self::signedInClient('second@example.test');
    }

    private static function limiter(string $name): RateLimiterFactoryInterface
    {
        $limiter = self::getContainer()->get('limiter.'.$name);
        self::assertInstanceOf(RateLimiterFactoryInterface::class, $limiter);

        return $limiter;
    }
}
