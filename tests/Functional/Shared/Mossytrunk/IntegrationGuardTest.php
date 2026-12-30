<?php

declare(strict_types=1);

namespace App\Tests\Functional\Shared\Mossytrunk;

use App\Tests\Support\Json;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;

final class IntegrationGuardTest extends WebTestCase
{
    private const string TOKEN = 'test-mossytrunk-token-0123456789abcdef';
    private const string ADDRESS = '203.0.113.9';
    private const array RIGHT = ['REMOTE_ADDR' => self::ADDRESS, 'HTTP_AUTHORIZATION' => 'Bearer '.self::TOKEN];

    protected function tearDown(): void
    {
        $_ENV['MOSSYTRUNK_TOKEN'] = self::TOKEN;

        parent::tearDown();
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function endpoints(): iterable
    {
        yield 'the push' => ['PUT', '/integrations/catalogue'];
        yield 'the orders' => ['GET', '/integrations/orders'];
    }

    #[DataProvider('endpoints')]
    public function testAnUnusableTokenHidesTheEndpoint(string $method, string $url): void
    {
        $_ENV['MOSSYTRUNK_TOKEN'] = str_repeat('a', 31);
        $client = self::createClient();

        $client->request($method, $url, server: ['HTTP_AUTHORIZATION' => 'Bearer '.str_repeat('a', 31)]);

        self::assertResponseStatusCodeSame(404);
        self::assertSame('', $client->getResponse()->getContent());
    }

    #[DataProvider('endpoints')]
    public function testATokenOf32CharactersOpensTheEndpoint(string $method, string $url): void
    {
        $_ENV['MOSSYTRUNK_TOKEN'] = str_repeat('a', 32);
        $client = self::createClient();

        $client->request($method, $url);

        self::assertResponseStatusCodeSame(401);
    }

    #[DataProvider('endpoints')]
    public function testAWrongTokenIsRefused(string $method, string $url): void
    {
        $client = self::createClient();

        $client->request($method, $url, server: ['HTTP_AUTHORIZATION' => 'Bearer wrong', 'CONTENT_LENGTH' => (string) (8 * 1024 * 1024 + 1)]);

        self::assertResponseStatusCodeSame(401);
        self::assertResponseHeaderSame('WWW-Authenticate', 'Bearer');
    }

    #[DataProvider('endpoints')]
    public function testAnOversizeRequestIsRefused(string $method, string $url): void
    {
        $client = self::createClient();

        $client->request($method, $url, server: self::RIGHT + ['CONTENT_LENGTH' => (string) (8 * 1024 * 1024 + 1)]);

        self::assertResponseStatusCodeSame(422);
        self::assertResponseHeaderSame('Content-Type', 'application/problem+json');
        $problem = Json::decode((string) $client->getResponse()->getContent());
        self::assertSame(['catalogue.too_large', 'A catalogue weighs 8 MB at most.'], [Json::string($problem, 'code'), Json::string($problem, 'detail')]);
    }

    #[DataProvider('endpoints')]
    public function testAnAddressThatFailedTenTimesIsSlowedDown(string $method, string $url): void
    {
        $client = self::createClient();
        self::getContainer()->get('limiter.integration_authentication')->create(self::ADDRESS)->consume(10);

        $client->request($method, $url, server: self::RIGHT);

        self::assertResponseStatusCodeSame(429);
        self::assertResponseHasHeader('Retry-After');
    }
}
