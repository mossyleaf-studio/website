<?php

declare(strict_types=1);

namespace App\Content\Application\EditLegalPage;

use App\Content\Domain\LegalKind;

final readonly class EditLegalPage
{
    public function __construct(
        public LegalKind $kind,
        public string $text,
        public string $textFr,
    ) {
    }
}
