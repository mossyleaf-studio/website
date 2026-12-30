<?php

declare(strict_types=1);

namespace App\Storefront\Application\PublishSite;

use App\Storefront\Domain\PublicPage;

final readonly class PublishSite
{
    public function __construct(public PublicPage $page)
    {
    }
}
