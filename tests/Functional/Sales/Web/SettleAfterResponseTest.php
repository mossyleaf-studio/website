<?php

declare(strict_types=1);

namespace App\Tests\Functional\Sales\Web;

use App\Sales\Domain\OrderStatus;
use App\Tests\Functional\Sales\ShopsOnline;
use App\Tests\Support\FakeSumUp;
use App\Tests\Support\SharedFiles;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Test\ClockSensitiveTrait;

final class SettleAfterResponseTest extends WebTestCase
{
    use ClockSensitiveTrait;
    use ShopsOnline;

    protected function tearDown(): void
    {
        self::forgetCheckouts();
        SharedFiles::clear();
        parent::tearDown();
    }

    public function testAShopPageSettlesAnOverdueOrderAfterItsResponse(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        $clock->sleep(36 * 60);
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);

        $client->request('GET', '/beta/fr/cart');

        self::assertResponseIsSuccessful();
        self::assertSame(OrderStatus::Paid, self::order($placed['token'], fresh: true)->status());
    }

    public function testASecondRequestWithinTheMinuteDoesNotAskSumUp(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        $clock->sleep(36 * 60);
        self::sumUp()->settle($placed['paymentId'], FakeSumUp::PAID);
        self::ensureKernelShutdown();
        $client = self::signedInClient('second@example.test');
        self::getContainer()->get('limiter.settle')->create('site')->consume();

        $client->jsonRequest('POST', '/beta/api/shop/en/quote', ['lines' => []]);

        self::assertResponseIsSuccessful();
        self::assertSame(OrderStatus::Pending, self::order($placed['token'], fresh: true)->status());
    }

    public function testSumUpBeingDownChangesNothingInTheAnswer(): void
    {
        $clock = self::mockTime('2026-11-20 10:00:00');
        $client = self::stockedClient();
        $placed = self::placeThroughTheShop($client);
        $clock->sleep(36 * 60);
        self::sumUp()->goDown();

        $client->request('GET', '/beta/fr/cart');

        self::assertResponseIsSuccessful();
        self::assertSame(OrderStatus::Pending, self::order($placed['token'], fresh: true)->status());
    }
}
