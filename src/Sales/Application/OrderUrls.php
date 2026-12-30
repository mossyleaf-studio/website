<?php

declare(strict_types=1);

namespace App\Sales\Application;

use App\Shared\Domain\Locale;

interface OrderUrls
{
    public function statusPage(string $token, Locale $locale, bool $test): string;

    public function webhook(): string;
}
