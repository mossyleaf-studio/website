<?php

declare(strict_types=1);

namespace App\Tests\Unit\Convention\Domain;

use App\Content\Domain\Exception\InvalidLinkUrl;
use App\Convention\Domain\Convention;
use App\Convention\Domain\Exception\ConventionEndsBeforeStart;
use App\Convention\Domain\Exception\ConventionFromMossytrunk;
use App\Shared\Domain\Exception\EmptyText;
use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\Translation;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;

final class ConventionTest extends TestCase
{
    public function testAConventionKeepsItsDaysPlaceAndNote(): void
    {
        $convention = Convention::plan(' Japan Expo ', ' Paris Nord Villepinte ', new \DateTimeImmutable('2027-07-08 15:30'), new \DateTimeImmutable('2027-07-11'), ' https://www.japan-expo-paris.com/ ', Translation::of('Hall 5', 'Hall 5, stand B12'));

        self::assertSame(
            ['Japan Expo', 'Paris Nord Villepinte', '2027-07-08', '2027-07-11', 'https://www.japan-expo-paris.com/', 'Hall 5, stand B12'],
            [$convention->name(), $convention->place(), $convention->startsOn()->format('Y-m-d'), $convention->endsOn()->format('Y-m-d'), $convention->url(), $convention->note()->fr],
        );
    }

    #[DataProvider('scheduleChanges')]
    public function testAConventionFromMossytrunkKeepsItsNamePlaceAndDays(string $name, string $place, string $startsOn, string $endsOn): void
    {
        $convention = Convention::pushed(new Ulid(), 'Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-11'));
        $convention->revise(' Japan Expo ', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-11'), 'https://japan.example/', Translation::of('Hall 5', ''));
        self::assertSame(['https://japan.example/', 'Hall 5', false], [$convention->url(), $convention->note()->en, $convention->isShown()]);

        $this->expectException(ConventionFromMossytrunk::class);

        $convention->revise($name, $place, new \DateTimeImmutable($startsOn), new \DateTimeImmutable($endsOn), null, Translation::none());
    }

    /** @return iterable<string, array{string, string, string, string}> */
    public static function scheduleChanges(): iterable
    {
        yield 'name' => ['Japan Expo Sud', 'Paris', '2027-07-08', '2027-07-11'];
        yield 'place' => ['Japan Expo', 'Lyon', '2027-07-08', '2027-07-11'];
        yield 'first day' => ['Japan Expo', 'Paris', '2027-07-09', '2027-07-11'];
        yield 'last day' => ['Japan Expo', 'Paris', '2027-07-08', '2027-07-12'];
    }

    public function testTheWebsiteIsOptional(): void
    {
        $convention = Convention::plan('Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-08'), ' ', Translation::none());
        self::assertNull($convention->url());

        $convention->revise('Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-09'), null, Translation::none());
        self::assertSame([null, '2027-07-09'], [$convention->url(), $convention->endsOn()->format('Y-m-d')]);
    }

    public function testAConventionDoesNotEndBeforeItStarts(): void
    {
        $this->expectException(ConventionEndsBeforeStart::class);

        Convention::plan('Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-07 23:59'), null, Translation::none());
    }

    #[DataProvider('refusedUrls')]
    public function testTheWebsiteIsAnHttpsAddress(string $url): void
    {
        $this->expectException(InvalidLinkUrl::class);

        Convention::plan('Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-08'), $url, Translation::none());
    }

    /** @return iterable<array{string}> */
    public static function refusedUrls(): iterable
    {
        yield ['http://www.japan-expo-paris.com/'];
        yield ['javascript:alert(1)'];
        yield ['https://'.str_repeat('a', Convention::MAX_URL).'.com'];
    }

    /** @param class-string<\Throwable> $exception */
    #[DataProvider('refusedTexts')]
    public function testTheTextsStayWithinTheirLimits(string $name, string $place, Translation $note, string $exception): void
    {
        $this->expectException($exception);

        Convention::plan($name, $place, new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-08'), null, $note);
    }

    /** @return iterable<string, array{string, string, Translation, class-string<\Throwable>}> */
    public static function refusedTexts(): iterable
    {
        yield 'empty name' => [' ', 'Paris', Translation::none(), EmptyText::class];
        yield 'empty place' => ['Japan Expo', '', Translation::none(), EmptyText::class];
        yield 'long name' => [str_repeat('é', Convention::MAX_NAME + 1), 'Paris', Translation::none(), TextTooLong::class];
        yield 'long place' => ['Japan Expo', str_repeat('é', Convention::MAX_PLACE + 1), Translation::none(), TextTooLong::class];
        yield 'long note' => ['Japan Expo', 'Paris', Translation::of('', str_repeat('é', Convention::MAX_NOTE + 1)), TextTooLong::class];
    }

    public function testAConventionIsOverOnceItsLastDayHasPassed(): void
    {
        $convention = Convention::plan('Japan Expo', 'Paris', new \DateTimeImmutable('2027-07-08'), new \DateTimeImmutable('2027-07-11'), null, Translation::none());

        self::assertSame([false, false, true], [
            $convention->isOverOn(new \DateTimeImmutable('2027-07-08')),
            $convention->isOverOn(new \DateTimeImmutable('2027-07-11 23:59')),
            $convention->isOverOn(new \DateTimeImmutable('2027-07-12')),
        ]);
    }
}
