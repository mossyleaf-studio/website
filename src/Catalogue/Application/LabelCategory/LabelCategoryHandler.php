<?php

declare(strict_types=1);

namespace App\Catalogue\Application\LabelCategory;

use App\Catalogue\Application\CategoryView;
use App\Catalogue\Domain\CategoryRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;

final readonly class LabelCategoryHandler
{
    public function __construct(
        private CategoryRepository $categories,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(LabelCategory $command): CategoryView
    {
        $category = $this->categories->get($command->id);
        $category->relabel(Translation::of($command->label, $command->labelFr));
        $this->transaction->commit();

        return CategoryView::of($category);
    }
}
