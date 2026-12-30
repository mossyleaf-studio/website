<?php

declare(strict_types=1);

namespace App\Catalogue\Application\ReorderCategories;

use App\Catalogue\Application\CategoryView;
use App\Catalogue\Domain\Category;
use App\Catalogue\Domain\CategoryRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Ordering;

final readonly class ReorderCategoriesHandler
{
    public function __construct(
        private CategoryRepository $categories,
        private Transaction $transaction,
    ) {
    }

    /** @return list<CategoryView> */
    public function __invoke(ReorderCategories $command): array
    {
        $categories = $this->categories->all();
        Ordering::apply($categories, $command->ids);
        $this->transaction->commit();

        usort($categories, static fn (Category $a, Category $b): int => $a->position() <=> $b->position());

        return CategoryView::list($categories);
    }
}
