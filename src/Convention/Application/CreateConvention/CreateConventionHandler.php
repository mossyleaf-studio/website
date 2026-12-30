<?php

declare(strict_types=1);

namespace App\Convention\Application\CreateConvention;

use App\Convention\Application\ConventionQueries;
use App\Convention\Application\ConventionView;
use App\Convention\Domain\Convention;
use App\Convention\Domain\ConventionRepository;
use App\Shared\Application\Transaction;
use App\Shared\Domain\Translation;

final readonly class CreateConventionHandler
{
    public function __construct(
        private ConventionRepository $conventions,
        private ConventionQueries $queries,
        private Transaction $transaction,
    ) {
    }

    public function __invoke(CreateConvention $command): ConventionView
    {
        $convention = Convention::plan($command->name, $command->place, $command->startsOn, $command->endsOn, $command->url, Translation::of($command->note, $command->noteFr));
        $this->conventions->add($convention);
        $this->transaction->commit();

        return $this->queries->view($convention);
    }
}
