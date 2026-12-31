<?php

declare(strict_types=1);

namespace App\Tests\Functional\Shared\Infrastructure\Github;

use App\Shared\Application\Changelog\Release;
use App\Shared\Infrastructure\Github\GithubReleases;
use App\Tests\Support\Json;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Cache\Adapter\ArrayAdapter;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Component\HttpClient\Response\MockResponse;

final class GithubReleasesTest extends TestCase
{
    private const array RELEASE = ['tag_name' => 'v2030.01.15.0900', 'published_at' => '2030-01-15T09:00:00Z', 'body' => null];

    public function testTheReleasesAreReadOnceAndKeptOneHour(): void
    {
        $requests = [];
        $limits = [];
        $client = new MockHttpClient(static function (string $method, string $url, array $options) use (&$requests, &$limits): MockResponse {
            $limits = [$options['max_redirects'] ?? null, $options['timeout'] ?? null, $options['max_duration'] ?? null];
            $requests[] = [$method, $url, Json::at($options, 'normalized_headers', 'user-agent', 0), Json::at($options, 'normalized_headers', 'accept', 0), \array_key_exists('authorization', Json::array($options, 'normalized_headers'))];

            return new JsonMockResponse([self::RELEASE]);
        });
        $clock = new MockClock();
        $gateway = new GithubReleases($client, new ArrayAdapter(clock: $clock));
        $request = ['GET', 'https://api.github.com/repos/mossyleaf-studio/website/releases?per_page=30', 'User-Agent: mossyleaf.studio', 'Accept: application/vnd.github+json', false];

        $first = $gateway->latest();
        $clock->sleep(3599);
        self::assertEquals([0, 2, 2], $limits);
        $second = $gateway->latest();
        self::assertSame(1, $client->getRequestsCount());
        self::assertEquals($first, $second);
        self::assertEquals([new Release('v2030.01.15.0900', '2030-01-15T09:00:00Z', '')], $first);

        $clock->sleep(2);
        $gateway->latest();
        self::assertSame(2, $client->getRequestsCount());
        self::assertEquals([$request, $request], $requests);
    }

    /** @return iterable<string, array{MockResponse}> */
    public static function failures(): iterable
    {
        yield 'error status' => [new MockResponse('rate limited', ['http_code' => 403])];
        yield 'unreachable' => [new MockResponse('', ['error' => 'down'])];
        yield 'not JSON' => [new MockResponse('<html>')];
        yield 'an object' => [new MockResponse('{"message": "no"}')];
        yield 'an empty object' => [new MockResponse('{}')];
        yield 'no tag' => [new JsonMockResponse([['published_at' => '2030-01-15T09:00:00Z']])];
        yield 'no date' => [new JsonMockResponse([['tag_name' => 'v1', 'published_at' => null]])];
    }

    #[DataProvider('failures')]
    public function testAFailureIsUnavailableForAMinuteThenReadAgain(MockResponse $failure): void
    {
        $client = new MockHttpClient([$failure, new JsonMockResponse([self::RELEASE])]);
        $clock = new MockClock();
        $gateway = new GithubReleases($client, new ArrayAdapter(clock: $clock));

        $failed = $gateway->latest();
        $clock->sleep(50);
        $remembered = $gateway->latest();

        self::assertNull($failed);
        self::assertNull($remembered);
        self::assertSame(1, $client->getRequestsCount());

        $clock->sleep(20);
        $retried = $gateway->latest();

        self::assertCount(1, $retried ?? []);
    }
}
