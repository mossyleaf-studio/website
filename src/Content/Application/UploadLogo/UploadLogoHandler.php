<?php

declare(strict_types=1);

namespace App\Content\Application\UploadLogo;

use App\Content\Application\SiteTextView;
use App\Content\Domain\Logo;
use App\Content\Domain\SiteText;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Media\ImageResizer;
use App\Shared\Application\Media\ImageStorage;
use App\Shared\Application\Media\MediaSweeper;
use Symfony\Component\Uid\Ulid;

final readonly class UploadLogoHandler
{
    public const int MAX_SIDE = 800;

    public function __construct(
        private SiteTextRepository $texts,
        private ImageResizer $resizer,
        private ImageStorage $storage,
        private MediaSweeper $media,
    ) {
    }

    public function __invoke(UploadLogo $command): SiteTextView
    {
        $image = $this->resizer->resize($command->path, self::MAX_SIDE);

        $text = $this->media->whileStoring(function () use ($image): SiteText {
            $text = $this->texts->current();
            $text->useLogo(new Logo($this->storage->store(new Ulid(), $image), $image->width, $image->height));
            $this->texts->save($text);

            return $text;
        });
        $this->media->sweep();

        return SiteTextView::of($text);
    }
}
