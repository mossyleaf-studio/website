<?php

declare(strict_types=1);

namespace App\Content\Application\EditIdentity;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Transaction;

final readonly class EditIdentityHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditIdentity $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->editIdentity($command->studioName, $command->intro, $command->metaDescription, $command->searchTitle, $command->introFr, $command->metaDescriptionFr, $command->searchTitleFr);
        $this->texts->save($text);
        $this->transaction->commit();

        return SiteTextView::of($text);
    }
}
