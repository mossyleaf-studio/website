<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Integration;

use App\Catalogue\Application\ReplaceCatalogue\PushedProduct;
use App\Catalogue\Application\ReplaceCatalogue\ReplaceCatalogue;
use App\Convention\Application\ReplaceEvents\PushedEvent;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class CataloguePayload
{
    /**
     * @param list<CatalogueProductPayload>    $products
     * @param list<string>                     $leftOut
     * @param list<CatalogueEventPayload>|null $events
     */
    public function __construct(
        #[Assert\Valid]
        public array $products,
        #[Assert\All([new Assert\Type('string')])]
        public array $leftOut = [],
        #[Assert\Valid]
        public ?array $events = null,
    ) {
    }

    public function command(): ReplaceCatalogue
    {
        return new ReplaceCatalogue(array_map(static fn (CatalogueProductPayload $product): PushedProduct => $product->pushed(), $this->products), $this->leftOut, $this->events());
    }

    /** @return list<PushedEvent>|null */
    private function events(): ?array
    {
        return null === $this->events ? null : array_map(static fn (CatalogueEventPayload $event): PushedEvent => $event->pushed(), $this->events);
    }
}
