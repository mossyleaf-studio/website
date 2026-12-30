<?php

declare(strict_types=1);

namespace App\Content\Application\ChooseFont;

use App\Content\Application\FontLibrary;
use App\Content\Application\SiteTextView;
use App\Content\Domain\SiteText;
use App\Content\Domain\SiteTextRepository;
use App\Content\Domain\Typeface;
use App\Shared\Application\Media\FontStorage;
use App\Shared\Application\Media\MediaSweeper;
use Symfony\Component\Uid\Ulid;

final readonly class ChooseFontHandler
{
    public function __construct(
        private SiteTextRepository $texts,
        private FontLibrary $library,
        private FontStorage $storage,
        private MediaSweeper $media,
    ) {
    }

    public function __invoke(ChooseFont $command): SiteTextView
    {
        $font = '' === trim($command->family) ? null : $this->library->download(Typeface::family($command->family), $command->role->preferredWeight());

        $text = $this->media->whileStoring(function () use ($command, $font): SiteText {
            $text = $this->texts->current();
            $text->useFont($command->role, null === $font ? null : new Typeface($font->family, $this->storage->store(new Ulid(), $font), $font->weight));
            $this->texts->save($text);

            return $text;
        });
        $this->media->sweep();

        return SiteTextView::of($text);
    }
}
