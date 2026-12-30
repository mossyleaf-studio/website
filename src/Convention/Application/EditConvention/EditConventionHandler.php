<?php

declare(strict_types=1);

namespace App\Convention\Application\EditConvention;

use App\Convention\Application\ConventionQueries;
use App\Convention\Application\ConventionView;
use App\Convention\Domain\ConventionRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;

final readonly class EditConventionHandler
{
    public function __construct(
        private ConventionRepository $conventions,
        private ConventionQueries $queries,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(EditConvention $command): ConventionView
    {
        $convention = $this->conventions->get($command->id);
        $convention->revise($command->name, $command->place, $command->startsOn, $command->endsOn, $command->url, Translation::of($command->note, $command->noteFr));
        $this->transaction->commit();

        return $this->queries->view($convention);
    }
}
