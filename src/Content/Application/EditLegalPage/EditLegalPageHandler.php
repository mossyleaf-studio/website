<?php

declare(strict_types=1);

namespace App\Content\Application\EditLegalPage;

use App\Content\Application\LegalPageView;
use App\Content\Domain\LegalPageRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;
use Psr\Clock\ClockInterface;

final readonly class EditLegalPageHandler
{
    public function __construct(
        private LegalPageRepository $pages,
        private ClockInterface $clock,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditLegalPage $command): LegalPageView
    {
        $page = $this->pages->get($command->kind);
        $page->write(Translation::of($command->text, $command->textFr), $this->clock->now());
        $this->pages->save($page);
        $this->transaction->commit();

        return LegalPageView::of($page);
    }
}
