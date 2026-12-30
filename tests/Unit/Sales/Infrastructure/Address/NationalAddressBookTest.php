<?php

declare(strict_types=1);

namespace App\Tests\Unit\Sales\Infrastructure\Address;

use App\Sales\Application\AddressSuggestion;
use App\Sales\Infrastructure\Address\NationalAddressBook;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\JsonMockResponse;
use Symfony\Component\HttpClient\Response\MockResponse;

final class NationalAddressBookTest extends TestCase
{
    public function testCloseAddressesAreSuggestedOnce(): void
    {
        self::assertEquals(
            [new AddressSuggestion('8 Boulevard du Port', '95000', 'Cergy'), new AddressSuggestion('12 Rue des Mots Passants', '50170', 'Pontorson')],
            self::search('8 bd du port', [
                self::found('8 Boulevard du Port', '95000', 'Cergy'),
                self::found('8 Boulevard du Port', '95000', 'Cergy'),
                self::found('12 Rue des Mots Passants 50170 Pontorson', '50170', 'Pontorson', score: 0.64),
            ]),
        );
    }

    public function testTheTypedNumberIsKeptWhenOnlyTheStreetIsKnown(): void
    {
        foreach (['5 bis rue de la paix' => '5 bis Rue de la Paix', '5bis, rue de la paix' => '5bis Rue de la Paix', '8 boulevard' => '8 Rue de la Paix', 'rue de la paix' => 'Rue de la Paix'] as $query => $line1) {
            self::assertEquals([new AddressSuggestion($line1, '75002', 'Paris')], self::search($query, [self::found('Rue de la Paix', '75002', 'Paris', 'street')]), $query);
        }
    }

    public function testFarMatchesTownsAndOverseasAddressesAreLeftOut(): void
    {
        self::assertSame([], self::search('5 rue de paris', [
            self::found('5 Rue Curie', '23200', 'Aubusson', score: 0.54),
            self::found('Paris', '75001', 'Paris', 'municipality'),
            self::found('5 Rue de Paris', '97400', 'Saint-Denis'),
            ['properties' => ['score' => 0.9, 'type' => 'street']],
            'nonsense',
        ]));
    }

    public function testAbbreviationsAreSearchedInFull(): void
    {
        foreach (['20 bd voltaire' => '20 boulevard voltaire', '9 Av. Gal Leclerc' => '9 avenue général Leclerc', '5 rue St-Jean' => '5 rue saint-Jean', '2 allée du Stade' => '2 allée du Stade', "3 rue de l'Avenir" => "3 rue de l'Avenir"] as $typed => $searched) {
            $response = new JsonMockResponse(['features' => []]);
            new NationalAddressBook(new MockHttpClient($response))->search($typed);
            parse_str((string) parse_url($response->getRequestUrl(), \PHP_URL_QUERY), $query);
            self::assertSame($searched, $query['q'] ?? null);
        }
    }

    public function testAServiceThatFailsAnswersNothingRatherThanNoAddress(): void
    {
        foreach ([new MockResponse('', ['http_code' => 503]), new MockResponse('<html>'), new MockResponse('', ['error' => 'timeout'])] as $response) {
            self::assertNull(new NationalAddressBook(new MockHttpClient($response))->search('8 boulevard du port'));
        }
    }

    /**
     * @param list<mixed> $features
     *
     * @return list<AddressSuggestion>|null
     */
    private static function search(string $query, array $features): ?array
    {
        return new NationalAddressBook(new MockHttpClient(new JsonMockResponse(['features' => $features])))->search($query);
    }

    /** @return array{properties: array<string, float|string>} */
    private static function found(string $name, string $postalCode, string $city, string $type = 'housenumber', float $score = 0.9): array
    {
        return ['properties' => ['score' => $score, 'type' => $type, 'name' => $name, 'postcode' => $postalCode, 'city' => $city]];
    }
}
