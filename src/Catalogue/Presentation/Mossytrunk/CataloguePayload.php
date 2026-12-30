<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Mossytrunk;

use App\Catalogue\Application\ReplaceCatalogue\PushedProduct;
use App\Catalogue\Application\ReplaceCatalogue\ReplaceCatalogue;
use App\Convention\Application\ReplaceEvents\PushedEvent;
use App\Convention\Application\ReplaceEvents\ReplaceEvents;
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

    public function catalogue(): ReplaceCatalogue
    {
        return new ReplaceCatalogue(array_map(static fn (CatalogueProductPayload $product): PushedProduct => $product->pushed(), $this->products), $this->leftOut);
    }

    public function events(): ?ReplaceEvents
    {
        return null === $this->events ? null : new ReplaceEvents(array_map(static fn (CatalogueEventPayload $event): PushedEvent => $event->pushed(), $this->events));
    }
}
