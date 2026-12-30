<?php

declare(strict_types=1);

namespace App\Sales\Application\CheckPayment;

use App\Sales\Application\ConfirmPayment\ConfirmPayment;
use App\Sales\Application\ConfirmPayment\ConfirmPaymentHandler;
use App\Sales\Application\OrderView;
use App\Sales\Domain\OrderRepository;

final readonly class CheckPaymentHandler
{
    public function __construct(
        private OrderRepository $orders,
        private ConfirmPaymentHandler $confirmPayment,
    ) {
    }

    public function __invoke(CheckPayment $command): OrderView
    {
        $paymentId = $this->orders->get($command->id)->paymentId();
        if (null !== $paymentId) {
            ($this->confirmPayment)(new ConfirmPayment($paymentId));
        }

        return OrderView::of($this->orders->get($command->id));
    }
}
