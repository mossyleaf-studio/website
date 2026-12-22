<?php

declare(strict_types=1);

namespace App\Presentation\Integration;

use App\Application\Catalogue\ReplaceCatalogue\PushedProduct;
use App\Application\Catalogue\ReplaceCatalogue\ReplaceCatalogue;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class CataloguePayload
{
    /**
     * @param list<CatalogueProductPayload> $products
     * @param list<string>                  $leftOut
     */
    public function __construct(
        #[Assert\Valid]
        public array $products,
        #[Assert\All([new Assert\Type('string')])]
        public array $leftOut = [],
    ) {
    }

    public function command(): ReplaceCatalogue
    {
        return new ReplaceCatalogue(array_map(static fn (CatalogueProductPayload $product): PushedProduct => $product->pushed(), $this->products), $this->leftOut);
    }
}
