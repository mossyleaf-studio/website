<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

interface MediaLock
{
    public function acquire(): void;
}
