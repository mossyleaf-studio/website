<?php

declare(strict_types=1);

namespace App\Content\Application\DeleteLink;

use App\Content\Domain\LinkRepository;
use App\Shared\Application\Transaction;

final readonly class DeleteLinkHandler
{
    public function __construct(
        private LinkRepository $links,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(DeleteLink $command): void
    {
        $this->links->remove($this->links->get($command->id));
        $this->transaction->commit();
    }
}
