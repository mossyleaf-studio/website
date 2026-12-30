<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

use Symfony\Component\Uid\Ulid;

interface FontStorage
{
    public const string URL_PREFIX = '/media/fonts/';

    public function store(Ulid $id, DownloadedFont $font): string;

    public function delete(string $file): void;

    public function path(string $file): ?string;

    /** @return list<string> */
    public function files(): array;
}
