<?php

declare(strict_types=1);

namespace App\Convention\Application\HideConvention;

use App\Convention\Application\ConventionQueries;
use App\Convention\Application\ConventionView;
use App\Convention\Domain\ConventionRepository;
use App\Shared\Application\Transaction;

final readonly class HideConventionHandler
{
    public function __construct(
        private ConventionRepository $conventions,
        private ConventionQueries $queries,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(HideConvention $command): ConventionView
    {
        $convention = $this->conventions->get($command->id);
        $convention->hide();
        $this->transaction->commit();

        return $this->queries->view($convention);
    }
}
