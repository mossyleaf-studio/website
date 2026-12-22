<?php

declare(strict_types=1);

namespace App\Application\Content\ShowConvention;

use App\Application\Content\ConventionQueries;
use App\Application\Content\ConventionView;
use App\Application\Transaction;
use App\Domain\Content\ConventionRepository;

final readonly class ShowConventionHandler
{
    public function __construct(
        private ConventionRepository $conventions,
        private ConventionQueries $queries,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(ShowConvention $command): ConventionView
    {
        $convention = $this->conventions->get($command->id);
        $convention->show();
        $this->transaction->commit();

        return $this->queries->view($convention);
    }
}
