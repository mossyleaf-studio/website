<?php

declare(strict_types=1);

namespace App\Content\Presentation\Api;

use App\Content\Domain\PublicPage;

final readonly class PublicationPayload
{
    public function __construct(public PublicPage $page = PublicPage::Full)
    {
    }
}
