<?php

declare(strict_types=1);

namespace App\Tests\Unit\Convention\Presentation\Web\Shop;

use App\Convention\Presentation\Web\Shop\DateRangeExtension;
use App\Shared\Domain\Locale;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Translation\LocaleSwitcher;

final class DateRangeExtensionTest extends TestCase
{
    #[DataProvider('cases')]
    public function testARangeReadsAsTheSharedCaseSays(string $startsOn, string $endsOn, string $english, string $french): void
    {
        self::assertSame([$english, $french], [DateRangeExtension::format($startsOn, $endsOn, Locale::En), DateRangeExtension::format($startsOn, $endsOn, Locale::Fr)]);
    }

    public function testTheFilterWritesInThePageLanguage(): void
    {
        $locales = new LocaleSwitcher('fr', []);

        self::assertSame('12–14 juin 2027', new DateRangeExtension($locales)->range('2027-06-12', '2027-06-14'));
    }

    #[DataProvider('stubs')]
    public function testTheTicketStubReadsAsTheVueOne(string $startsOn, string $endsOn, Locale $locale, string $days, string $month, ?string $year): void
    {
        self::assertSame(['days' => $days, 'month' => $month, 'year' => $year], DateRangeExtension::stubOf($startsOn, $endsOn, $locale, 2027));
    }

    public function testTheStubFilterWritesInThePageLanguage(): void
    {
        self::assertSame('juin', new DateRangeExtension(new LocaleSwitcher('fr', []))->stub('2027-06-12', '2027-06-14')['month']);
    }

    /** @return iterable<string, array{string, string, Locale, string, string, ?string}> */
    public static function stubs(): iterable
    {
        yield 'one day this year' => ['2027-06-12', '2027-06-12', Locale::En, '12', 'June', null];
        yield 'days of one month' => ['2028-06-12', '2028-06-14', Locale::Fr, '12–14', 'juin', '2028'];
        yield 'two months' => ['2027-09-30', '2027-10-02', Locale::En, '30–2', 'Sept–Oct', null];
        yield 'same day of two months' => ['2027-01-05', '2027-02-05', Locale::Fr, '5–5', 'janv.–févr.', null];
        yield 'two years' => ['2027-12-31', '2028-01-01', Locale::En, '31–1', 'Dec–Jan', '2027–2028'];
    }

    /** @return iterable<string, array{string, string, string, string}> */
    public static function cases(): iterable
    {
        $cases = json_decode((string) file_get_contents(\dirname(__DIR__, 5).'/Fixtures/date-ranges.json'), true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($cases);

        foreach ($cases as $case) {
            self::assertIsArray($case);
            self::assertIsString($case['startsOn']);
            self::assertIsString($case['endsOn']);
            self::assertIsString($case['en']);
            self::assertIsString($case['fr']);

            yield $case['en'] => [$case['startsOn'], $case['endsOn'], $case['en'], $case['fr']];
        }
    }
}
