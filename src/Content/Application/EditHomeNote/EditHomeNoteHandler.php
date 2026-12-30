<?php

declare(strict_types=1);

namespace App\Content\Application\EditHomeNote;

use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Transaction;

final readonly class EditHomeNoteHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditHomeNote $command): SiteTextView
    {
        $text = $this->texts->current();
        $text->editHomeNote($command->title, $command->text);
        $this->texts->save($text);
        $this->transaction->commit();

        return SiteTextView::of($text);
    }
}
