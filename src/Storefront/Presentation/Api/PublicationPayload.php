<?php

declare(strict_types=1);

namespace App\Storefront\Presentation\Api;

use App\Storefront\Domain\PublicPage;

final readonly class PublicationPayload
{
    public function __construct(public PublicPage $page = PublicPage::Full)
    {
    }
}
