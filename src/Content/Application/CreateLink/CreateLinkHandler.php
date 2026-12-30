<?php

declare(strict_types=1);

namespace App\Content\Application\CreateLink;

use App\Content\Application\DraftLinkView;
use App\Content\Domain\Link;
use App\Content\Domain\LinkRepository;
use App\Shared\Application\Transaction;

final readonly class CreateLinkHandler
{
    public function __construct(
        private LinkRepository $links,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(CreateLink $command): DraftLinkView
    {
        $link = Link::create($command->title, $command->description, $command->url, $command->tape, $this->links->nextPosition(), $command->titleFr, $command->descriptionFr);
        $this->links->add($link);
        $this->transaction->commit();

        return DraftLinkView::of($link);
    }
}
