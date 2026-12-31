<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Sales\Application\CartLine;
use App\Sales\Application\CartPricer;
use App\Sales\Application\PaymentState;
use App\Sales\Application\Quote;
use App\Sales\Application\QuoteIssue;
use App\Sales\Application\ReserveCart\ReserveCart;
use App\Sales\Application\ReserveCart\ReserveCartHandler;
use App\Sales\Application\ReserveCart\ReservedCart;
use App\Sales\Domain\Exception\CartOutdated;
use App\Sales\Domain\Exception\OrderAwaitingPayment;
use App\Sales\Domain\Exception\PaymentUnavailable;
use App\Sales\Domain\OrderStatus;
use App\Shared\Domain\Locale;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class ReserveCartTest extends WebTestCase
{
    use ClockSensitiveTrait;
    use PlacesOrders;

    private const string ANNE = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    private const string BEN = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

    protected function setUp(): void
    {
        $this->doubles();
    }

    public function testReservingTwoOfThreeLeavesOneForAnotherCart(): void
    {
        self::stockTheShop();

        $reserved = self::reserve(self::ANNE, [['STI-MOTH', 2]]);

        self::assertSame(['STI-MOTH' => 2], $reserved->lines);
        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));
        self::assertSame(1, self::quote(self::BEN, 'STI-MOTH', 3)->lines[0]->quantity);
        self::assertSame(['STI-MOTH' => 1], self::reserve(self::BEN, [['STI-MOTH', 1]])->lines);
        self::assertSame(0, self::available('stickers-moth', 'STI-MOTH'));
    }

    public function testTheLastUnitGoesToTheFirstCartAndTheRestOfAnAskGoesToTheSecond(): void
    {
        self::stockTheShop();

        self::assertSame(['PRI-OWL' => 1], self::reserve(self::ANNE, [['PRI-OWL', 1]])->lines);

        $second = self::reserve(self::BEN, [['PRI-OWL', 1], ['STI-MOTH', 5]]);
        self::assertSame(['STI-MOTH' => 3], $second->lines);
        self::assertSame([['removed', 'PRI-OWL'], ['reduced', 'STI-MOTH']], array_map(static fn (QuoteIssue $issue): array => [$issue->type, $issue->sku], $second->issues));
        self::assertSame(1, self::rows('PRI-OWL'));
    }

    public function testRemovingALineOrLoweringItFreesTheUnitsAtOnce(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 3], ['PRI-OWL', 1]]);
        self::assertSame([0, 0], [self::available('stickers-moth', 'STI-MOTH'), self::available('prints-owl', 'PRI-OWL')]);

        self::reserve(self::ANNE, [['STI-MOTH', 1]]);

        self::assertSame([2, 1], [self::available('stickers-moth', 'STI-MOTH'), self::available('prints-owl', 'PRI-OWL')]);
    }

    public function testAReservationCountsForAnHourAndOnlyARaisedLineGetsANewHour(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();
        self::assertSame(3600, self::reserve(self::ANNE, [['STI-MOTH', 1]])->expiresIn);

        $clock->sleep(1800);
        self::assertSame(1800, self::reserve(self::ANNE, [['STI-MOTH', 1]])->expiresIn);
        self::assertSame(1800, self::reserve(self::ANNE, [['STI-MOTH', 1], ['PRI-OWL', 1]])->expiresIn);

        $clock->sleep(1799);
        self::assertSame(1, self::reserve(self::ANNE, [['STI-MOTH', 1], ['PRI-OWL', 1]])->expiresIn);
        self::assertSame(2, self::available('stickers-moth', 'STI-MOTH'));

        $clock->sleep(1);
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH'));
        self::assertSame(1800, self::reserve(self::ANNE, [['PRI-OWL', 1]])->expiresIn);
        self::assertNull(self::reserve(self::ANNE, [])->expiresIn);
    }

    public function testAfterTheHourACartIsReservedAgainOrCorrectedWhenAnotherTookTheUnits(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 3], ['PRI-OWL', 1]]);
        $clock->sleep(3600);
        self::reserve(self::BEN, [['STI-MOTH', 2]]);

        $again = self::reserve(self::ANNE, [['STI-MOTH', 3], ['PRI-OWL', 1]]);

        self::assertSame(['STI-MOTH' => 1, 'PRI-OWL' => 1], $again->lines);
        self::assertSame([['reduced', 'STI-MOTH']], array_map(static fn (QuoteIssue $issue): array => [$issue->type, $issue->sku], $again->issues));
        self::assertSame(3600, $again->expiresIn);
    }

    public function testACataloguePushLeavesTheReservationsAlone(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 2]]);

        self::push([self::product(12, 'Stickers', 'Moth', 300, 5)]);
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH'));

        self::push([self::product(15, 'Prints', 'Owl', 1200, 1)]);
        self::assertSame(2, self::rows('STI-MOTH', true));
    }

    public function testAHiddenProductIsRefusedOnThePublicRouteAndAcceptedInThePreview(): void
    {
        self::stockTheShop();

        self::assertSame([[], ['CAR-BEE' => 1]], [self::reserve(self::ANNE, [['CAR-BEE', 1]])->lines, self::reserve(self::ANNE, [['CAR-BEE', 1]], true)->lines]);
    }

    public function testACartThatReservedTheLastUnitQuotesAndOrdersItOthersSeeItTaken(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['PRI-OWL', 1]]);

        self::assertSame([], self::quote(self::ANNE, 'PRI-OWL', 1)->issues);
        self::assertSame('removed', self::quote(self::BEN, 'PRI-OWL', 1)->issues[0]->type);
        self::assertSame('removed', self::quote(null, 'PRI-OWL', 1)->issues[0]->type);

        $placed = $this->placeOrder([['PRI-OWL', 1]], 1850, cart: self::ANNE);

        self::assertSame(OrderStatus::Pending, self::order($placed->token)->status());
        self::assertSame(self::ANNE, self::order($placed->token)->cart());
    }

    public function testAnotherCartWithoutTheIdCannotOrderTheReservedUnit(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['PRI-OWL', 1]]);

        $this->expectException(CartOutdated::class);
        $this->placeOrder([['PRI-OWL', 1]], 1850, cart: self::BEN);
    }

    public function testAUnitHeldByAReservationThenByItsOrderIsCountedOnce(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 2]]);
        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));

        $this->placeOrder([['STI-MOTH', 2]], 1250, cart: self::ANNE);

        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));
    }

    public function testWhenTheCheckoutCannotOpenTheReservationStaysAndTheOrderHoldsNothing(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 2]]);
        $this->gateway->down = true;

        try {
            $this->placeOrder([['STI-MOTH', 2]], 1250, cart: self::ANNE);
            self::fail();
        } catch (PaymentUnavailable) {
        }

        self::assertSame(1, self::rows('STI-MOTH'));
        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));
    }

    public function testAPaymentTakesTheStockOnceAndDeletesTheReservationsOfTheCart(): void
    {
        self::stockTheShop();
        self::reserve(self::ANNE, [['STI-MOTH', 1], ['PRI-OWL', 1]]);
        $placed = $this->placeOrder([['STI-MOTH', 1]], 950, cart: self::ANNE);
        $this->gateway->pay('checkout-1');

        $this->confirm('checkout-1');
        $this->confirm('checkout-1');

        self::assertSame([2, 2, 1, 0], [self::stockOf('STI-MOTH'), self::available('stickers-moth', 'STI-MOTH'), self::available('prints-owl', 'PRI-OWL'), self::rows('STI-MOTH') + self::rows('PRI-OWL')]);
        self::assertNull(self::order($placed->token, fresh: true)->cart());
    }

    public function testACustomerWhoseUnpaidOrderHoldsTheLastUnitSeesItAvailableButCannotOrderTwice(): void
    {
        self::stockTheShop();
        $this->placeOrder([['PRI-OWL', 1]], 1850, cart: self::ANNE);

        self::assertSame([], self::quote(self::ANNE, 'PRI-OWL', 1)->issues);
        try {
            $this->placeOrder([['PRI-OWL', 1]], 1850, cart: self::ANNE);
            self::fail();
        } catch (OrderAwaitingPayment) {
        }
        self::assertSame(1, self::orderCount());
    }

    public function testACustomerWithStockToSpareCanOrderAgain(): void
    {
        self::stockTheShop();
        $this->placeOrder([['STI-MOTH', 1]], 950, cart: self::ANNE);

        $this->placeOrder([['STI-MOTH', 2]], 1250, cart: self::ANNE);

        self::assertSame(2, self::orderCount());
    }

    public function testADeclinedOrderKeepsItsUnitsUntilSumUpAnswersAfterItsTimeAndAnUnreachableSumUpChangesNothing(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();
        $placed = $this->placeOrder([['STI-MOTH', 2]], 1250);
        $this->gateway->script('checkout-1', PaymentState::Failed);
        $this->confirm('checkout-1');
        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));

        $clock->sleep(36 * 60);
        $this->gateway->down = true;
        try {
            $this->confirm('checkout-1');
            self::fail();
        } catch (PaymentUnavailable) {
        }
        self::assertSame([OrderStatus::Failed, 1], [self::order($placed->token, fresh: true)->status(), self::available('stickers-moth', 'STI-MOTH')]);

        $this->gateway->down = false;
        $this->confirm('checkout-1');
        self::assertSame([OrderStatus::Expired, 3], [self::order($placed->token, fresh: true)->status(), self::available('stickers-moth', 'STI-MOTH')]);
    }

    public function testADeclinedOrderThatSumUpReportsPaidAfterItsTimeBecomesPaid(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();
        $placed = $this->placeOrder([['STI-MOTH', 2]], 1250);
        $this->gateway->script('checkout-1', PaymentState::Failed);
        $this->confirm('checkout-1');
        $clock->sleep(36 * 60);
        $this->gateway->pay('checkout-1');

        $this->confirm('checkout-1');

        self::assertSame(OrderStatus::Paid, self::order($placed->token, fresh: true)->status());
    }

    /** @param list<array{string, int}> $lines */
    private static function reserve(string $cart, array $lines, bool $preview = false): ReservedCart
    {
        return self::getContainer()->get(ReserveCartHandler::class)(new ReserveCart(
            $cart,
            array_map(static fn (array $line): CartLine => new CartLine($line[0], $line[1]), $lines),
            $preview,
            Locale::En,
            '203.0.113.50',
        ));
    }

    private static function quote(?string $cart, string $sku, int $quantity): Quote
    {
        return self::getContainer()->get(CartPricer::class)->quote([new CartLine($sku, $quantity)], 'FR', false, Locale::En, $cart);
    }

    private static function rows(string $sku, bool $units = false): int
    {
        $connection = self::getContainer()->get(EntityManagerInterface::class)->getConnection();

        $count = $connection->fetchOne('SELECT '.($units ? 'COALESCE(SUM(quantity), 0)' : 'COUNT(*)').' FROM shop_reservation WHERE sku = ?', [$sku]);
        self::assertIsNumeric($count);

        return (int) $count;
    }
}
