<?php

declare(strict_types=1);

namespace App\Content\Domain;

interface PublishedSiteRepository
{
    public function current(): ?PublishedSite;

    public function add(PublishedSite $site): void;
}
