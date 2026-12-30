<?php

declare(strict_types=1);

namespace App\Content\Application;

interface FaviconPainter
{
    public function paint(string $file): ?string;
}
