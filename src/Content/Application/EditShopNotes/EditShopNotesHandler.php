<?php

declare(strict_types=1);

namespace App\Content\Application\EditShopNotes;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Transaction;

final readonly class EditShopNotesHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditShopNotes $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->editShopNotes($command->announcement, $command->announcementFr, $command->priceNote, $command->priceNoteFr);
        $this->texts->save($text);
        $this->transaction->commit();

        return SiteTextView::of($text);
    }
}
