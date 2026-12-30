<?php

declare(strict_types=1);

namespace App\Shared\Domain\Exception;

interface DetailedRefusal
{
    /** @return array<string, mixed> */
    public function details(): array;
}
