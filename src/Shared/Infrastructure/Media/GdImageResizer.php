<?php

declare(strict_types=1);

namespace App\Shared\Infrastructure\Media;

use App\Shared\Application\Media\ImageResizer;
use App\Shared\Application\Media\ResizedImage;
use App\Shared\Domain\Exception\ImageTooLarge;
use App\Shared\Domain\Exception\UnsupportedImage;

final readonly class GdImageResizer implements ImageResizer
{
    private const int QUALITY = 86;

    public function resize(string $path, int $maxSide = self::MAX_SIDE): ResizedImage
    {
        $source = $this->open($path);
        $width = imagesx($source);
        $height = imagesy($source);
        $scale = min(1, $maxSide / max($width, $height));
        $targetWidth = max(1, (int) round($width * $scale));
        $targetHeight = max(1, (int) round($height * $scale));

        $target = imagecreatetruecolor($targetWidth, $targetHeight);
        if (false === $target) {
            throw new UnsupportedImage();
        }
        imagealphablending($target, false);
        imagesavealpha($target, true);
        imagecopyresampled($target, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $width, $height);

        ob_start();
        $written = imagewebp($target, null, self::QUALITY);
        $bytes = (string) ob_get_clean();
        if (!$written || '' === $bytes) {
            throw new UnsupportedImage();
        }

        return new ResizedImage($bytes, $targetWidth, $targetHeight);
    }

    private function open(string $path): \GdImage
    {
        $size = @getimagesize($path);
        if (false !== $size && $size[0] * $size[1] > ImageTooLarge::MAX_MEGAPIXELS * 1_000_000) {
            throw new ImageTooLarge(ImageTooLarge::MAX_MEGABYTES);
        }
        $image = $this->decode($path, false === $size ? null : $size[2]);
        if (!$image instanceof \GdImage) {
            throw new UnsupportedImage();
        }
        if (!imageistruecolor($image)) {
            imagepalettetotruecolor($image);
        }

        return $image;
    }

    private function decode(string $path, ?int $type): \GdImage|false
    {
        return match ($type) {
            \IMAGETYPE_JPEG => @imagecreatefromjpeg($path),
            \IMAGETYPE_PNG => @imagecreatefrompng($path),
            \IMAGETYPE_WEBP => @imagecreatefromwebp($path),
            \IMAGETYPE_AVIF => \function_exists('imagecreatefromavif') ? @imagecreatefromavif($path) : false,
            default => false,
        };
    }
}
