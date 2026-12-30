<?php

declare(strict_types=1);

namespace App\Catalogue\Infrastructure\Persistence\Doctrine;

use App\Catalogue\Domain\Product;
use App\Catalogue\Domain\ProductPhoto;
use App\Catalogue\Domain\ProductRepository;
use App\Catalogue\Domain\ProductVariant;
use App\Shared\Domain\Exception\NotFound;
use Doctrine\ORM\EntityManagerInterface;
use Doctrine\ORM\Query;
use Symfony\Component\Uid\Ulid;

final readonly class DoctrineProductRepository implements ProductRepository
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function lock(): void
    {
        $this->entityManager->getConnection()->executeStatement('LOCK TABLE '.$this->entityManager->getClassMetadata(Product::class)->getTableName().' IN SHARE ROW EXCLUSIVE MODE');
    }

    public function add(Product $product): void
    {
        $this->entityManager->persist($product);
    }

    public function get(Ulid $id): Product
    {
        return $this->entityManager->find(Product::class, $id) ?? throw new NotFound('product', (string) $id);
    }

    public function withSlug(string $slug): ?Product
    {
        return $this->entityManager->getRepository(Product::class)->findOneBy(['slug' => $slug]);
    }

    public function all(): array
    {
        return $this->entityManager
            ->createQuery('SELECT p, c, co, v, ph FROM '.Product::class.' p JOIN p.category c LEFT JOIN p.collection co LEFT JOIN p.variants v LEFT JOIN p.photos ph ORDER BY p.position ASC, p.id ASC')
            ->getResult();
    }

    public function forSale(bool $hiddenToo): array
    {
        /** @var list<Product> $products */
        $products = $this->onSale($hiddenToo)->getResult();

        return $products;
    }

    public function forSaleWithSkus(bool $hiddenToo, array $skus): array
    {
        /** @var list<Product> $products */
        $products = $this->onSale($hiddenToo, ' AND EXISTS (SELECT wv.id FROM '.ProductVariant::class.' wv WHERE wv.product = p AND wv.sku IN (:skus))')
            ->setParameter('skus', $skus)
            ->getResult();

        return $products;
    }

    public function variantsWithSkus(array $skus): array
    {
        if ([] === $skus) {
            return [];
        }

        /** @var list<ProductVariant> $variants */
        $variants = $this->entityManager
            ->createQuery('SELECT v FROM '.ProductVariant::class.' v WHERE v.sku IN (:skus)')
            ->setParameter('skus', $skus)
            ->setHint(Query::HINT_REFRESH, true)
            ->getResult();

        return $variants;
    }

    /** @return Query<mixed, mixed> */
    private function onSale(bool $hiddenToo, string $narrowed = ''): Query
    {
        return $this->entityManager
            ->createQuery('SELECT p, c, co, v, ph FROM '.Product::class.' p JOIN p.category c LEFT JOIN p.collection co LEFT JOIN p.variants v LEFT JOIN p.photos ph WHERE p.retiredAt IS NULL AND '.OnSale::PRODUCT_P.($hiddenToo ? '' : ' AND p.visible = true').$narrowed.' ORDER BY p.position ASC, p.id ASC');
    }

    public function photoFiles(): array
    {
        $photos = $this->entityManager->getRepository(ProductPhoto::class)->findAll();

        return [
            ...array_map(static fn (ProductPhoto $photo): string => $photo->file(), $photos),
            ...array_map(static fn (ProductPhoto $photo): string => $photo->thumbFile(), $photos),
        ];
    }
}
