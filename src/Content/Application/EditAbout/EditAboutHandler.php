<?php

declare(strict_types=1);

namespace App\Content\Application\EditAbout;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Transaction;

final readonly class EditAboutHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditAbout $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->editAbout($command->title, $command->text, $command->titleFr, $command->textFr);
        $this->texts->save($text);
        $this->transaction->commit();

        return SiteTextView::of($text);
    }
}
