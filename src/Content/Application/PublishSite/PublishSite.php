<?php

declare(strict_types=1);

namespace App\Content\Application\PublishSite;

use App\Content\Domain\PublicPage;

final readonly class PublishSite
{
    public function __construct(public PublicPage $page)
    {
    }
}
