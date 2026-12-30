<?php

declare(strict_types=1);

namespace App\Sales\Application\EditShippingZone;

use App\Sales\Domain\Zone;

final readonly class EditShippingZone
{
    public function __construct(
        public Zone $zone,
        public int $price,
        public ?int $freeFrom,
        public bool $enabled,
    ) {
    }
}
