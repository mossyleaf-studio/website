<?php

declare(strict_types=1);

namespace App\Content\Application\ReorderLinks;

use App\Content\Application\DraftLinkView;
use App\Content\Domain\Link;
use App\Content\Domain\LinkRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Ordering;

final readonly class ReorderLinksHandler
{
    public function __construct(
        private LinkRepository $links,
        private Transaction $transaction,
    ) {
    }

    /** @return list<DraftLinkView> */
    public function __invoke(ReorderLinks $command): array
    {
        $links = $this->links->all();
        Ordering::apply($links, $command->ids);
        $this->transaction->commit();

        usort($links, static fn (Link $a, Link $b): int => $a->position() <=> $b->position());

        return DraftLinkView::list($links);
    }
}
