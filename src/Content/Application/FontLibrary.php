<?php

declare(strict_types=1);

namespace App\Content\Application;

interface FontLibrary
{
    /** @return list<string> */
    public function families(): array;

    public function download(string $family, int $preferredWeight): DownloadedFont;
}
