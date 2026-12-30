<?php

declare(strict_types=1);

namespace App\Sales\Application;

enum PaymentState: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Failed = 'failed';
    case Expired = 'expired';
}
