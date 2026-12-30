<?php

declare(strict_types=1);

namespace App\Contact\Application;

use App\Contact\Application\SendContactMessage\SendContactMessage;

interface StudioMailbox
{
    public function isOpen(): bool;

    public function hasTransport(): bool;

    public function deliver(SendContactMessage $message): void;
}
