<?php

declare(strict_types=1);

namespace App\Content\Application;

final readonly class PublicSnapshot
{
    public function __construct(
        public string $content,
        public ?\DateTimeImmutable $publishedAt = null,
    ) {
    }
}
