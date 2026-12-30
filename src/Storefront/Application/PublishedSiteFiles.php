<?php

declare(strict_types=1);

namespace App\Storefront\Application;

use App\Shared\Application\Media\FilesInUse;
use App\Storefront\Domain\PublishedSiteRepository;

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
