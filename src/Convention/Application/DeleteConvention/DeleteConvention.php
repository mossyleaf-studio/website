<?php

declare(strict_types=1);

namespace App\Convention\Application\DeleteConvention;

use Symfony\Component\Uid\Ulid;

final readonly class DeleteConvention
{
    public function __construct(public Ulid $id)
    {
    }
}
