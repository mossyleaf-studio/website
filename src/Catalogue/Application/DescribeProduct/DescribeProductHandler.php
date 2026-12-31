<?php

declare(strict_types=1);

namespace App\Catalogue\Application\DescribeProduct;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\Exception\SlugTaken;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\AtomicChange;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;

final readonly class DescribeProductHandler
{
    public function __construct(
        private ProductRepository $products,
        private Transaction $transaction,
        private AtomicChange $atomicChange,
    ) {
    }

    public function __invoke(DescribeProduct $command): ProductView
    {
        return $this->atomicChange->apply(fn (): ProductView => $this->describe($command));
    }

    private function describe(DescribeProduct $command): ProductView
    {
        $product = $this->products->get($command->id);
        $slug = trim($command->slug);
        $this->products->lock();
        $owner = $this->products->withSlug($slug);
        if (null !== $owner && $owner !== $product) {
            throw new SlugTaken($slug);
        }

        $product->useSlug($slug);
        $product->describe(Translation::of($command->title, $command->titleFr), Translation::of($command->description, $command->descriptionFr), Translation::of(mb_trim($command->facts), mb_trim($command->factsFr)));
        $this->transaction->commit();

        return ProductView::of($product);
    }
}
