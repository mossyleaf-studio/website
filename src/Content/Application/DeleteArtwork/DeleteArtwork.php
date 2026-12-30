<?php

declare(strict_types=1);

namespace App\Content\Application\DeleteArtwork;

use Symfony\Component\Uid\Ulid;

final readonly class DeleteArtwork
{
    public function __construct(public Ulid $id)
    {
    }
}
