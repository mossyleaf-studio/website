<?php

declare(strict_types=1);

namespace App\Tests\Support;

use App\Sales\Infrastructure\Address\NationalAddressBook;
use Symfony\Component\HttpClient\DecoratorTrait;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Contracts\HttpClient\HttpClientInterface;
use Symfony\Contracts\HttpClient\ResponseInterface;

final class FakeAddresses implements HttpClientInterface
{
    use DecoratorTrait;

    private const array KNOWN = [
        ['12 Rue des Mousses', '69001', 'Lyon'],
        ['12 Rue des Mousses', '33800', 'Bordeaux'],
        ['8 Boulevard du Port', '95000', 'Cergy'],
        ['8 Boulevard du Port', '80000', 'Amiens'],
    ];

    /** @param array<string, mixed> $options */
    public function request(string $method, string $url, array $options = []): ResponseInterface
    {
        if (NationalAddressBook::SEARCH !== $url) {
            return $this->client->request($method, $url, $options);
        }

        return new MockHttpClient(static function (string $method, string $url): JsonMockResponse {
            parse_str((string) parse_url($url, \PHP_URL_QUERY), $query);

            return new JsonMockResponse(['features' => self::matching(\is_string($query['q'] ?? null) ? $query['q'] : '')]);
        })->request($method, $url, $options);
    }

    /** @return list<array{properties: array<string, float|string>}> */
    private static function matching(string $query): array
    {
        $typed = explode(' ', mb_strtolower($query));
        $features = [];
        foreach (self::KNOWN as [$name, $postalCode, $city]) {
            $words = explode(' ', mb_strtolower("{$name} {$postalCode} {$city}"));
            if (array_all($typed, static fn (string $word): bool => array_any($words, static fn (string $known): bool => str_starts_with($known, $word) || (\strlen($word) > 2 && levenshtein($known, $word) < 2)))) {
                $features[] = ['properties' => ['score' => 0.9, 'type' => 'housenumber', 'name' => $name, 'postcode' => $postalCode, 'city' => $city]];
            }
        }

        return $features;
    }
}
