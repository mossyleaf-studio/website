<?php

declare(strict_types=1);

namespace App\Content\Application\ReorderLinks;

final readonly class ReorderLinks
{
    /** @param list<string> $ids */
    public function __construct(public array $ids)
    {
    }
}
