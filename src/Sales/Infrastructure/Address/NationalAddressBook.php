<?php

declare(strict_types=1);

namespace App\Sales\Infrastructure\Address;

use App\Sales\Application\AddressBook;
use App\Sales\Application\AddressSuggestion;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

final readonly class NationalAddressBook implements AddressBook
{
    public const string SEARCH = 'https://data.geopf.fr/geocodage/search';

    private const array LIMITS = ['timeout' => 2, 'max_duration' => 3, 'max_redirects' => 0];
    private const int RESULTS = 5;
    private const float CLOSE_ENOUGH = 0.6;
    private const string NUMBER = '/^\d+\s*(?:bis|ter|quater|[a-d])?(?=[\s,])/i';
    private const string WORD = '/(?<![\p{L}\p{N}])\p{L}+(?:\.|(?![\p{L}\p{N}\'’]))/u';
    private const array IN_FULL = [
        'all' => 'allée', 'av' => 'avenue', 'ave' => 'avenue', 'bd' => 'boulevard', 'bld' => 'boulevard', 'blvd' => 'boulevard',
        'ch' => 'chemin', 'fg' => 'faubourg', 'fbg' => 'faubourg', 'gal' => 'général', 'imp' => 'impasse', 'pl' => 'place',
        'rte' => 'route', 'sq' => 'square', 'st' => 'saint', 'ste' => 'sainte',
    ];
    private const string OVERSEAS = '/^9[78]/';

    public function __construct(private HttpClientInterface $http)
    {
    }

    public function search(string $query): ?array
    {
        try {
            $answer = $this->http->request('GET', self::SEARCH, [
                ...self::LIMITS,
                'query' => ['q' => self::inFull($query), 'index' => 'address', 'autocomplete' => 1, 'limit' => self::RESULTS],
            ])->toArray();
        } catch (ExceptionInterface) {
            return null;
        }

        $number = 1 === preg_match(self::NUMBER, trim($query), $match) ? $match[0] : null;
        $suggestions = [];
        foreach (\is_array($answer['features'] ?? null) ? $answer['features'] : [] as $feature) {
            $suggestion = self::suggestion(\is_array($feature) ? ($feature['properties'] ?? null) : null, $number);
            if (null !== $suggestion && !\in_array($suggestion, $suggestions, false)) {
                $suggestions[] = $suggestion;
            }
        }

        return $suggestions;
    }

    private static function inFull(string $query): string
    {
        return (string) preg_replace_callback(self::WORD, static fn (array $word): string => self::IN_FULL[rtrim(mb_strtolower($word[0]), '.')] ?? $word[0], $query);
    }

    private static function suggestion(mixed $found, ?string $number): ?AddressSuggestion
    {
        if (!\is_array($found) || ($found['score'] ?? 0) < self::CLOSE_ENOUGH) {
            return null;
        }

        ['type' => $type, 'name' => $name, 'postcode' => $postalCode, 'city' => $city] = $found + ['type' => null, 'name' => null, 'postcode' => null, 'city' => null];
        if (!\in_array($type, ['housenumber', 'street'], true) || !\is_string($name) || !\is_string($postalCode) || !\is_string($city) || 1 === preg_match(self::OVERSEAS, $postalCode)) {
            return null;
        }

        $line1 = str_replace(" {$postalCode} {$city}", '', $name);

        return new AddressSuggestion('street' === $type && null !== $number ? "{$number} {$line1}" : $line1, $postalCode, $city);
    }
}
