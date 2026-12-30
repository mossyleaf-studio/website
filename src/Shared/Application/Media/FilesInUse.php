<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

use Symfony\Component\DependencyInjection\Attribute\AutoconfigureTag;

#[AutoconfigureTag]
interface FilesInUse
{
    /** @return list<string> */
    public function files(): array;
}
