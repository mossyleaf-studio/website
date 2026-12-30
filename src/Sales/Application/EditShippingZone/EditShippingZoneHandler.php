<?php

declare(strict_types=1);

namespace App\Sales\Application\EditShippingZone;

use App\Sales\Application\ShippingZoneView;
use App\Sales\Domain\ShippingZoneRepository;
use App\Shared\Application\Transaction;

final readonly class EditShippingZoneHandler
{
    public function __construct(
        private ShippingZoneRepository $zones,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditShippingZone $command): ShippingZoneView
    {
        $zone = $this->zones->get($command->zone);
        $zone->set($command->price, $command->freeFrom, $command->enabled);
        $this->transaction->commit();

        return ShippingZoneView::of($zone);
    }
}
