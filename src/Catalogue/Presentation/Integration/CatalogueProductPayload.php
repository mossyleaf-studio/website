<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Integration;

use App\Catalogue\Application\ReplaceCatalogue\PushedCategory;
use App\Catalogue\Application\ReplaceCatalogue\PushedCollection;
use App\Catalogue\Application\ReplaceCatalogue\PushedProduct;
use App\Catalogue\Application\ReplaceCatalogue\PushedVariant;
use App\Catalogue\Domain\Collection;
use App\Catalogue\Domain\Product;
use Symfony\Component\Uid\Ulid;
use Symfony\Component\Validator\Constraints as Assert;
use Symfony\Component\Validator\Context\ExecutionContextInterface;

final readonly class CatalogueProductPayload
{
    /**
     * @param list<CatalogueVariantPayload> $variants
     */
    public function __construct(
        #[Assert\NotBlank(message: 'id.invalid')]
        #[Assert\Ulid(message: 'id.invalid')]
        public string $id,
        public string $reference,
        public string $name,
        public mixed $category,
        public string $displayName,
        #[Assert\LessThanOrEqual(Product::MAX_PRICE)]
        public int $price,
        #[Assert\Valid]
        #[Assert\Count(min: 1)]
        public array $variants,
        public mixed $collection = new \stdClass(),
    ) {
    }

    #[Assert\Callback]
    public function categoryIsANameOrAnIdAndAName(ExecutionContextInterface $context): void
    {
        if (null !== $this->pushedCategory()) {
            return;
        }

        $context->buildViolation('category.invalid')->atPath('category')->addViolation();
    }

    #[Assert\Callback]
    public function collectionIsAnIdAndANameOrNull(ExecutionContextInterface $context): void
    {
        if ($this->collection instanceof \stdClass || null === $this->collection || null !== $this->pushedCollection()) {
            return;
        }

        $context->buildViolation('collection.invalid')->atPath('collection')->addViolation();
    }

    public function pushed(): PushedProduct
    {
        return new PushedProduct(
            Ulid::fromString($this->id),
            $this->reference,
            $this->name,
            $this->pushedCategory() ?? '',
            $this->displayName,
            $this->price,
            array_map(static fn (CatalogueVariantPayload $variant): PushedVariant => $variant->pushed(), $this->variants),
            $this->collection instanceof \stdClass ? false : $this->pushedCollection(),
        );
    }

    private function pushedCategory(): string|PushedCategory|null
    {
        if (!\is_array($this->category)) {
            return \is_string($this->category) ? $this->category : null;
        }
        $id = $this->category['id'] ?? null;
        $name = $this->category['name'] ?? null;
        if (!\is_string($id) || !Ulid::isValid($id) || !\is_string($name)) {
            return null;
        }

        return new PushedCategory($name, Ulid::fromString($id));
    }

    private function pushedCollection(): ?PushedCollection
    {
        $id = \is_array($this->collection) ? $this->collection['id'] ?? null : null;
        $name = \is_array($this->collection) && \is_string($this->collection['name'] ?? null) ? trim($this->collection['name']) : '';
        if (!\is_string($id) || !Ulid::isValid($id) || '' === $name || mb_strlen($name) > Collection::MAX_NAME) {
            return null;
        }

        return new PushedCollection(Ulid::fromString($id), $name);
    }
}
