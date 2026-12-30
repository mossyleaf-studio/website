<?php

declare(strict_types=1);

namespace App\Shared\Application;

interface MossytrunkToken
{
    public function isUsable(): bool;

    public function matches(#[\SensitiveParameter] string $candidate): bool;
}
