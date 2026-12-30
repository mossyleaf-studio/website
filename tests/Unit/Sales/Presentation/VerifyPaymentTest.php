<?php

declare(strict_types=1);

namespace App\Tests\Unit\Sales\Presentation;

use App\Catalogue\Domain\ProductRepository;
use App\Sales\Application\ConfirmPayment\ConfirmPaymentHandler;
use App\Sales\Application\OrderMails;
use App\Sales\Domain\Exception\PaymentUnavailable;
use App\Sales\Domain\OrderRepository;
use App\Sales\Domain\ReservationRepository;
use App\Sales\Presentation\VerifyPayment;
use App\Shared\Application\AtomicChange;
use App\Tests\Support\InMemoryPaymentGateway;
use App\Tests\Support\RecordingLogger;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;

final class VerifyPaymentTest extends TestCase
{
    /** @return iterable<string, array{\Throwable}> */
    public static function failures(): iterable
    {
        yield 'the gateway is down' => [new PaymentUnavailable()];
        yield 'the database fails' => [new \RuntimeException('SQLSTATE[55P03]: lock timeout on order chk-secret')];
    }

    #[DataProvider('failures')]
    public function testAFailedVerificationIsLoggedWithoutDetailsAndNeverEscapes(\Throwable $failure): void
    {
        $orders = $this->createStub(OrderRepository::class);
        $orders->method('withPaymentId')->willThrowException($failure);
        $logger = new RecordingLogger();
        $handler = new ConfirmPaymentHandler(new InMemoryPaymentGateway(), $orders, $this->createStub(ProductRepository::class), $this->createStub(ReservationRepository::class), $this->createStub(AtomicChange::class), $this->createStub(OrderMails::class), new MockClock(), new RecordingLogger());

        new VerifyPayment($handler, $logger)->verify('chk-secret');

        self::assertSame([['warning', 'A payment could not be verified.', ['failure' => $failure::class]]], $logger->logs);
    }
}
