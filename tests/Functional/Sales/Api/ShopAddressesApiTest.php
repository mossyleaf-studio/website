<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales\Api;

use App\Tests\Support\Json;
use App\Tests\Support\SignsInClient;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

final class ShopAddressesApiTest extends WebTestCase
{
    use SignsInClient;

    private const string URL = '/beta/api/shop/fr/addresses';

    public function testTheAddressesThatMatchAreAnswered(): void
    {
        $client = self::signedInClient();

        $client->jsonRequest('POST', self::URL, ['query' => '8 boulevard du port 95000']);
        self::assertResponseIsSuccessful();
        self::assertSame(['suggestions' => [['line1' => '8 Boulevard du Port', 'postalCode' => '95000', 'city' => 'Cergy']]], Json::decode((string) $client->getResponse()->getContent()));

        $client->jsonRequest('POST', self::URL, ['query' => ' ']);
        self::assertResponseStatusCodeSame(422);
    }

    public function testTooManySearchesAreRefused(): void
    {
        $client = self::signedInClient();
        self::limiter()->create('203.0.113.40')->consume(120);

        $client->jsonRequest('POST', self::URL, ['query' => '8 boulevard du port'], ['REMOTE_ADDR' => '203.0.113.40']);

        self::assertResponseStatusCodeSame(429);
        self::assertResponseHasHeader('Retry-After');
    }

    private static function limiter(): RateLimiterFactoryInterface
    {
        return self::getContainer()->get('limiter.addresses');
    }
}
