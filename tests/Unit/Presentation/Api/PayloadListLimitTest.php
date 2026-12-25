<?php

declare(strict_types=1);

namespace App\Tests\Unit\Presentation\Api;

use App\Application\Sales\CartPricer;
use App\Presentation\Api\Content\OrderPayload as Reordering;
use App\Presentation\Api\Shop\OrderPayload;
use App\Presentation\Api\Shop\QuoteLinePayload;
use App\Presentation\Api\Shop\QuotePayload;
use App\Presentation\Api\Shop\ReservationPayload;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Uid\Ulid;
use Symfony\Component\Validator\Validation;

final class PayloadListLimitTest extends TestCase
{
    /** @return iterable<string, array{string, int, \Closure(int): object}> */
    public static function lists(): iterable
    {
        $lines = static fn (int $count): array => array_fill(0, $count, new QuoteLinePayload('PRI-FOX-A4', 1));

        yield 'the lines of a quote' => ['lines', CartPricer::MAX_LINES, static fn (int $count): object => new QuotePayload($lines($count))];
        yield 'the lines of a reservation' => ['lines', CartPricer::MAX_LINES, static fn (int $count): object => new ReservationPayload('0123456789abcdef0123456789abcdef', $lines($count))];
        yield 'the lines of an order' => ['lines', CartPricer::MAX_LINES, static fn (int $count): object => new OrderPayload($lines($count))];
        yield 'the ids of a new order' => ['ids', Reordering::MAX_IDS, static fn (int $count): object => new Reordering(array_fill(0, $count, (string) new Ulid()))];
    }

    /** @param \Closure(int): object $payload */
    #[DataProvider('lists')]
    public function testAListHasAMaximum(string $field, int $max, \Closure $payload): void
    {
        self::assertFalse(self::refuses($field, $payload($max)));
        self::assertTrue(self::refuses($field, $payload($max + 1)));
    }

    private static function refuses(string $field, object $payload): bool
    {
        foreach (Validation::createValidatorBuilder()->enableAttributeMapping()->getValidator()->validate($payload) as $violation) {
            if ($field === $violation->getPropertyPath()) {
                return true;
            }
        }

        return false;
    }
}
