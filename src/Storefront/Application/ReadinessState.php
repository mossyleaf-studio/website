<?php

declare(strict_types=1);

namespace App\Storefront\Application;

enum ReadinessState: string
{
    case Ok = 'ok';
    case Blocker = 'blocker';
    case Warning = 'warning';
}
