<?php

declare(strict_types=1);

namespace App\Content\Application;

use App\Content\Domain\PublishedSiteRepository;
use App\Shared\Application\Media\FilesInUse;

final readonly class PublishedSiteFiles implements FilesInUse
{
    public function __construct(private PublishedSiteRepository $published)
    {
    }

    public function files(): array
    {
        return $this->published->current()?->files() ?? [];
    }
}
