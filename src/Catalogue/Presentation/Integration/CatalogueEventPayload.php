<?php

declare(strict_types=1);

namespace App\Catalogue\Presentation\Integration;

use App\Convention\Application\ReplaceEvents\PushedEvent;
use Symfony\Component\Uid\Ulid;
use Symfony\Component\Validator\Constraints as Assert;

final readonly class CatalogueEventPayload
{
    public function __construct(
        #[Assert\NotBlank(message: 'id.invalid')]
        #[Assert\Ulid(message: 'id.invalid')]
        public string $id,
        #[Assert\NotBlank(message: 'text.required', normalizer: 'trim')]
        public string $name,
        #[Assert\NotBlank(message: 'text.required', normalizer: 'trim')]
        public string $place,
        #[Assert\NotBlank(message: 'date.required')]
        #[Assert\Date(message: 'date.invalid')]
        public string $startsOn,
        #[Assert\NotBlank(message: 'date.required')]
        #[Assert\Date(message: 'date.invalid')]
        public string $endsOn,
    ) {
    }

    public function pushed(): PushedEvent
    {
        return new PushedEvent(Ulid::fromString($this->id), $this->name, $this->place, new \DateTimeImmutable($this->startsOn), new \DateTimeImmutable($this->endsOn));
    }
}
