<?php

declare(strict_types=1);

namespace App\Convention\Application\HideConvention;

use Symfony\Component\Uid\Ulid;

final readonly class HideConvention
{
    public function __construct(public Ulid $id)
    {
    }
}
