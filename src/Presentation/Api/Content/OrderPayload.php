<?php

declare(strict_types=1);

namespace App\Presentation\Api\Content;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class OrderPayload
{
    public const int MAX_IDS = 5000;

    /** @param list<string> $ids */
    public function __construct(
        #[Assert\Count(max: self::MAX_IDS)]
        #[Assert\All([new Assert\Ulid(message: 'id.invalid')])]
        public array $ids = [],
    ) {
    }
}
