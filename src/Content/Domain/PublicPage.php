<?php

declare(strict_types=1);

namespace App\Content\Domain;

enum PublicPage: string
{
    case Note = 'note';
    case Full = 'full';
}
