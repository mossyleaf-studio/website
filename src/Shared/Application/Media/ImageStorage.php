<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

use Symfony\Component\Uid\Ulid;

interface ImageStorage
{
    public const string URL_PREFIX = '/media/artworks/';

    public function store(Ulid $id, ResizedImage $image): string;

    public function delete(string $file): void;

    public function path(string $file): ?string;

    /** @return list<string> */
    public function files(): array;
}
