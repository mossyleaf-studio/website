<?php

declare(strict_types=1);

namespace App\Convention\Application\ShowConvention;

use Symfony\Component\Uid\Ulid;

final readonly class ShowConvention
{
    public function __construct(public Ulid $id)
    {
    }
}
