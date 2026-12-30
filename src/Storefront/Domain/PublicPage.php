<?php

declare(strict_types=1);

namespace App\Storefront\Domain;

enum PublicPage: string
{
    case Note = 'note';
    case Full = 'full';
}
