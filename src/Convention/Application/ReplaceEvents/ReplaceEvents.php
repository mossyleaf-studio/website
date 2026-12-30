<?php

declare(strict_types=1);

namespace App\Convention\Application\ReplaceEvents;

final readonly class ReplaceEvents
{
    /**
     * @param list<PushedEvent> $events
     */
    public function __construct(public array $events)
    {
    }
}
