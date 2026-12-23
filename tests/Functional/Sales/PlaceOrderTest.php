<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales;

use App\Application\Catalogue\CatalogueQueries;
use App\Application\Sales\CartLine;
use App\Application\Sales\CartPricer;
use App\Application\Sales\PaymentState;
use App\Domain\Sales\Exception\CartOutdated;
use App\Domain\Sales\Exception\EmptyCart;
use App\Domain\Sales\OrderLine;
use App\Domain\Sales\OrderRepository;
use App\Domain\Sales\OrderStatus;
use App\Domain\Sales\Zone;
use App\Domain\Shared\Locale;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class PlaceOrderTest extends WebTestCase
{
    use ClockSensitiveTrait;
    use PlacesOrders;

    protected function setUp(): void
    {
        $this->doubles();
    }

    public function testAPendingOrderCopiesTheLinesTheZoneAndTheTotalsThenOpensTheCheckout(): void
    {
        self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();

        $placed = $this->placeOrder([['PRI-FOX-A4', 2], ['STI-MOTH', 1]], 3950, 'FR', locale: Locale::Fr);

        $order = self::order($placed->token);
        self::assertSame([$order->reference(), 'https://pay.test/checkout-1'], [$placed->reference, $placed->paymentUrl]);
        self::assertMatchesRegularExpression('/^ML-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/', $placed->reference);
        self::assertSame(43, \strlen($placed->token));
        self::assertSame([OrderStatus::Pending, false, Locale::Fr, 'FR', Zone::France], [$order->status(), $order->isTest(), $order->locale(), $order->country(), $order->zone()]);
        self::assertSame([3300, 650, 3950], [$order->goods(), $order->shipping(), $order->total()]);
        self::assertSame(
            [['PRI-FOX-A4', 'Prints Fox', 'Affiche renard', 'A4', 1500, 2], ['STI-MOTH', 'Stickers Moth', 'Stickers Moth', null, 300, 1]],
            array_map(static fn (OrderLine $line): array => [$line->sku(), $line->name(), $line->title(), $line->variant(), $line->unitPrice(), $line->quantity()], $order->lines()),
        );
        self::assertSame(
            ['lou@example.test', 'Lou Martin', '+33 6 12 34 56 78', '1 rue des Fougères', 'Bâtiment B', '75011', 'Paris', null],
            [$order->email(), $order->name(), $order->phone(), $order->line1(), $order->line2(), $order->postalCode(), $order->city(), $order->region()],
        );
        self::assertEquals(new \DateTimeImmutable('2026-11-20 10:00:00'), $order->createdAt());
        self::assertEquals(new \DateTimeImmutable('2026-11-20 10:35:00'), $order->expiresAt());
        self::assertSame(['checkout-1', 'https://pay.test/checkout-1'], [$order->paymentId(), $order->paymentUrl()]);
        self::assertTrue(self::getContainer()->get(OrderRepository::class)->hasReference($placed->reference));

        self::assertCount(1, $this->gateway->opened);
        $opened = $this->gateway->opened[0];
        self::assertSame([$placed->reference, 3950, 'https://shop.test/webhooks/sumup', 'https://shop.test/fr/order/'.$placed->token], [$opened['reference'], $opened['amount'], $opened['webhookUrl'], $opened['redirectUrl']]);
        self::assertStringContainsString($placed->reference, $opened['description']);
        self::assertEquals(new \DateTimeImmutable('2026-11-20 10:30:00'), $opened['validUntil']);
    }

    public function testTheAmountAskedToThePaymentAddsUpTheVariantPrices(): void
    {
        $client = self::signedInClient();
        $ids = self::push([self::product(11, 'Prints', 'Fox', 500, ['A4' => 5, 'A5' => 5], prices: ['A5' => 300])]);
        self::show($client, $ids['prints-fox']);
        self::zone(Zone::France, 650, null, true);

        $order = self::order($this->placeOrder([['PRI-FOX-A4', 1], ['PRI-FOX-A5', 2]], 1750)->token);

        self::assertSame(1750, $order->total());
        self::assertSame([500, 300], array_map(static fn (OrderLine $line): int => $line->unitPrice(), $order->lines()));
    }

    public function testAnOrderPlacedThroughThePreviewIsATestOrderAndMaySellAHiddenProduct(): void
    {
        self::stockTheShop();

        $placed = $this->placeOrder([['CAR-BEE', 1]], 1150, preview: true);

        self::assertTrue(self::order($placed->token)->isTest());
        self::assertSame('https://shop.test/beta/en/order/'.$placed->token, $this->gateway->opened[0]['redirectUrl']);
        self::assertStringContainsString('TEST', $this->gateway->opened[0]['description']);
    }

    public function testAnOutdatedCartStoresNothingAndOpensNoCheckout(): void
    {
        self::stockTheShop();

        try {
            $this->placeOrder([['STI-MOTH', 1], ['PRI-FOX-A5', 1]], 950);
            self::fail('The cart should be outdated.');
        } catch (CartOutdated $exception) {
            self::assertSame('sales.cart_outdated', $exception->getMessage());
        }

        self::assertSame(0, self::orderCount());
        self::assertSame([], $this->gateway->opened);
    }

    public function testAnEmptyCartIsRefused(): void
    {
        self::stockTheShop();

        $this->expectException(EmptyCart::class);

        try {
            $this->placeOrder([], 650);
        } finally {
            self::assertSame(0, self::orderCount());
        }
    }

    public function testThePendingUnitsAreHeldOnTheProductPageAndInTheQuoteWithoutTouchingTheStock(): void
    {
        self::stockTheShop();

        $this->placeOrder([['STI-MOTH', 2]], 1250);

        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH'));
        self::assertSame(1, self::available('stickers-moth', 'STI-MOTH', true));
        self::assertSame('lastPieces', self::getContainer()->get(CatalogueQueries::class)->shopProduct('stickers-moth', false)?->variants[0]->state);
        self::assertSame(3, self::stockOf('STI-MOTH'));

        $quote = self::getContainer()->get(CartPricer::class)->quote([new CartLine('STI-MOTH', 3)], 'FR', false, Locale::En);
        self::assertSame([1, 1], [$quote->lines[0]->quantity, $quote->lines[0]->available]);
        self::assertSame('reduced', $quote->issues[0]->type);
    }

    public function testAnOrderPastItsTimeKeepsItsUnitsUntilSumUpAnswersThatItWasNotPaid(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        self::stockTheShop();
        $placed = $this->placeOrder([['STI-MOTH', 3]], 1550);

        $clock->sleep(36 * 60);
        self::assertSame(0, self::available('stickers-moth', 'STI-MOTH'));

        $this->gateway->script('checkout-1', PaymentState::Pending);
        $this->confirm('checkout-1');

        self::assertSame(OrderStatus::Expired, self::order($placed->token, fresh: true)->status());
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH'));
    }

    public function testTheLastUnitCannotBeOrderedTwice(): void
    {
        self::stockTheShop();

        $this->placeOrder([['PRI-OWL', 1]], 1850);

        $this->expectException(CartOutdated::class);
        $this->placeOrder([['PRI-OWL', 1]], 1850);
    }

    public function testACataloguePushDuringAPendingOrderKeepsTheHold(): void
    {
        self::stockTheShop();
        $this->placeOrder([['STI-MOTH', 2]], 1250);

        self::push(self::shopProducts(5));

        self::assertSame(5, self::stockOf('STI-MOTH'));
        self::assertSame(3, self::available('stickers-moth', 'STI-MOTH'));
    }
}
