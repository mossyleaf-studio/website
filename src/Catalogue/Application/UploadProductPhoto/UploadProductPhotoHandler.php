<?php

declare(strict_types=1);

namespace App\Catalogue\Application\UploadProductPhoto;

use App\Catalogue\Application\ProductView;
use App\Catalogue\Domain\PhotoFile;
use App\Catalogue\Domain\ProductPhoto;
use App\Catalogue\Domain\ProductRepository;
use App\Shared\Application\Media\ImageResizer;
use App\Shared\Application\Media\ImageStorage;
use App\Shared\Application\Media\MediaSweeper;
use Symfony\Component\Uid\Ulid;

final readonly class UploadProductPhotoHandler
{
    public const int THUMB_SIDE = 600;

    public function __construct(
        private ProductRepository $products,
        private ImageResizer $resizer,
        private ImageStorage $storage,
        private MediaSweeper $media,
    ) {
    }

    public function __invoke(UploadProductPhoto $command): ProductView
    {
        $product = $this->products->get($command->productId);
        $full = $this->resizer->resize($command->path);
        $thumb = $this->resizer->resize($command->path, self::THUMB_SIDE);
        $id = new Ulid();

        $this->media->whileStoring(fn (): ProductPhoto => $product->addPhoto(
            $id,
            new PhotoFile($this->storage->store($id, $full), $full->width, $full->height),
            new PhotoFile($this->storage->store(new Ulid(), $thumb), $thumb->width, $thumb->height),
        ));

        return ProductView::of($product);
    }
}
