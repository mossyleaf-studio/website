<?php

declare(strict_types=1);

namespace App\Content\Application\EditGalleryHeading;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Transaction;

final readonly class EditGalleryHeadingHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditGalleryHeading $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->editGallery($command->title, $command->titleFr);
        $this->texts->save($text);
        $this->transaction->commit();

        return SiteTextView::of($text);
    }
}
