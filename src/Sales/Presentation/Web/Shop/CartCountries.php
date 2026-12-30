<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Web\Shop;

use App\Sales\Application\ShippingZoneQueries;
use App\Sales\Domain\Country;
use App\Sales\Domain\Zone;
use App\Shared\Domain\Locale;
use Symfony\Component\Intl\Countries;

final readonly class CartCountries
{
    public function __construct(private ShippingZoneQueries $zones)
    {
    }

    /** @return list<array{code: string, name: string}> */
    public function deliverable(Locale $locale): array
    {
        $zones = $this->zones->enabled();
        $countries = [];
        foreach (Countries::getNames($locale->value) as $code => $name) {
            if (\in_array(Zone::of(Country::of($code)), $zones, true)) {
                $countries[] = ['code' => $code, 'name' => $name];
            }
        }

        return $countries;
    }
}
