<?php

declare(strict_types=1);

namespace App\Convention\Application\ReplaceEvents;

use App\Catalogue\Domain\Exception\DuplicateEntry;
use App\Convention\Application\ConventionQueries;
use App\Convention\Domain\Convention;
use App\Convention\Domain\ConventionRepository;

final readonly class ReplaceEventsHandler
{
    public function __construct(
        private ConventionRepository $conventions,
        private ConventionQueries $queries,
    ) {
    }

    public function __invoke(ReplaceEvents $command): void
    {
        $pushed = self::bySourceId($command->events);
        $today = $this->queries->today();

        foreach ($this->conventions->all() as $convention) {
            $id = (string) $convention->sourceId();
            if (isset($pushed[$id])) {
                $event = $pushed[$id];
                $convention->reschedule($event->name, $event->place, $event->startsOn, $event->endsOn);
                unset($pushed[$id]);
            } elseif (null !== $convention->sourceId() && !$convention->isOverOn($today)) {
                $this->conventions->remove($convention);
            }
        }
        foreach ($pushed as $event) {
            $this->conventions->add(Convention::pushed($event->id, $event->name, $event->place, $event->startsOn, $event->endsOn));
        }
    }

    /**
     * @param list<PushedEvent> $events
     *
     * @return array<string, PushedEvent>
     */
    private static function bySourceId(array $events): array
    {
        $byId = [];
        foreach ($events as $event) {
            $id = (string) $event->id;
            if (isset($byId[$id])) {
                throw new DuplicateEntry('event', $id);
            }
            $byId[$id] = $event;
        }

        return $byId;
    }
}
