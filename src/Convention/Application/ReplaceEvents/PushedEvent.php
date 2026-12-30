<?php

declare(strict_types=1);

namespace App\Convention\Application\ReplaceEvents;

use App\Convention\Domain\Convention;
use Symfony\Component\Uid\Ulid;

final readonly class PushedEvent
{
    public string $name;
    public string $place;

    public function __construct(
        public Ulid $id,
        string $name,
        string $place,
        public \DateTimeImmutable $startsOn,
        public \DateTimeImmutable $endsOn,
    ) {
        $this->name = mb_substr(trim($name), 0, Convention::MAX_NAME);
        $this->place = mb_substr(trim($place), 0, Convention::MAX_PLACE);
    }
}
