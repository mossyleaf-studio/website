<?php

declare(strict_types=1);

namespace App\Application\Sales;

interface PaymentGateway
{
    public function isReady(bool $test): bool;

    public function open(string $reference, int $amount, string $description, string $webhookUrl, string $redirectUrl, \DateTimeImmutable $validUntil, bool $test): OpenedCheckout;

    public function find(string $id, bool $test): CheckoutState;
}
