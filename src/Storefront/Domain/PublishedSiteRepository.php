<?php

declare(strict_types=1);

namespace App\Storefront\Domain;

interface PublishedSiteRepository
{
    public function current(): ?PublishedSite;

    public function add(PublishedSite $site): void;
}
