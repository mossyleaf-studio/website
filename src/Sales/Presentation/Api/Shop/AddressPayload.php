<?php

declare(strict_types=1);

namespace App\Sales\Presentation\Api\Shop;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class AddressPayload
{
    public const int MAX_QUERY = 200;

    public function __construct(
        #[Assert\NotBlank(message: 'text.required', normalizer: 'trim')]
        #[Assert\Length(max: self::MAX_QUERY, maxMessage: 'text.too_long')]
        public string $query = '',
    ) {
    }
}
