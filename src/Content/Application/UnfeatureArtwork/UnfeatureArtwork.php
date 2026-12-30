<?php

declare(strict_types=1);

namespace App\Content\Application\UnfeatureArtwork;

use Symfony\Component\Uid\Ulid;

final readonly class UnfeatureArtwork
{
    public function __construct(public Ulid $id)
    {
    }
}
