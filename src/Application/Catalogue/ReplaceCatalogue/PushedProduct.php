<?php

declare(strict_types=1);

namespace App\Application\Catalogue\ReplaceCatalogue;

use Symfony\Component\Uid\Ulid;

final readonly class PushedProduct
{
    public string $reference;
    public PushedCategory $category;

    /**
     * @param list<PushedVariant> $variants
     */
    public function __construct(
        public Ulid $id,
        string $reference,
        public string $name,
        string|PushedCategory $category,
        public string $displayName,
        public int $price,
        public array $variants,
        public PushedCollection|false|null $collection = false,
    ) {
        $this->reference = trim($reference);
        $this->category = $category instanceof PushedCategory ? $category : new PushedCategory($category);
    }
}
