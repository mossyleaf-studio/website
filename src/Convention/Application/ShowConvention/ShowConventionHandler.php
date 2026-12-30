<?php

declare(strict_types=1);

namespace App\Convention\Application\ShowConvention;

use App\Convention\Application\ConventionQueries;
use App\Convention\Application\ConventionView;
use App\Convention\Domain\ConventionRepository;
use App\Shared\Application\Transaction;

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
