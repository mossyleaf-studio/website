<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Symfony\Component\HttpClient\DecoratorTrait;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Component\HttpClient\Response\MockResponse;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

final class FakeGithub implements HttpClientInterface
{
    use DecoratorTrait;

    public const string LONG_SUBJECT = 'Keep a very long subject readable withoutanyspaceinthisreallylongwordthatmustwrapsomewhereonasmallphonescreenwithoutspilling';

    private bool $down = false;

    public function breakDown(): void
    {
        $this->down = true;
    }

    /** @param array<string, mixed> $options */
    public function request(string $method, string $url, array $options = []): ResponseInterface
    {
        if ('api.github.com' !== parse_url($url, \PHP_URL_HOST)) {
            return $this->client->request($method, $url, $options);
        }
        $answer = $this->down ? new MockResponse('', ['http_code' => 503]) : new JsonMockResponse(self::releases());

        return new MockHttpClient($answer)->request($method, $url, $options);
    }

    /** @return list<array{tag_name: string, published_at: string, body: string|null}> */
    private static function releases(): array
    {
        return [
            ['tag_name' => 'v2030.01.15.0900', 'published_at' => '2030-01-15T09:00:00Z', 'body' => "### Features\n\n- **orders:** Ship the order check (#12)\n- ".self::LONG_SUBJECT." (#14)\n\n### Bug Fixes\n\n- **stock:** Round the lot cost (#13)\n\n### Chores\n\n- Tidy the fixtures (#15)"],
            ['tag_name' => 'v2030.01.08.1000', 'published_at' => '2030-01-08T10:00:00Z', 'body' => "### Features\n\n- **shop:** Open the shop (#3) (**BREAKING**)"],
            ['tag_name' => 'v2030.01.01.0800', 'published_at' => '2030-01-01T08:00:00Z', 'body' => null],
        ];
    }
}
