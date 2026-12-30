<?php

declare(strict_types=1);

namespace App\Content\Domain;

enum LegalKind: string
{
    case Terms = 'terms';
    case LegalNotice = 'legal-notice';
    case Privacy = 'privacy-policy';
}
