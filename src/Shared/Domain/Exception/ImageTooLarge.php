<?php

declare(strict_types=1);

namespace App\Shared\Domain\Exception;

final class ImageTooLarge extends DomainException
{
    public const int MAX_MEGABYTES = 20;
    public const int MAX_MEGAPIXELS = 50;

    public function __construct(int $maxMegabytes)
    {
        parent::__construct('content.image_too_large', ['max' => $maxMegabytes, 'megapixels' => self::MAX_MEGAPIXELS]);
    }
}
