<?php

declare(strict_types=1);

namespace App\Tests\Unit\Application\Content;

use App\Application\AtomicChange;
use App\Application\Content\ArtworkStorage;
use App\Application\Content\FontStorage;
use App\Application\Content\MediaSweeper;
use App\Domain\Catalogue\ProductRepository;
use App\Domain\Content\ArtworkRepository;
use App\Domain\Content\PublishedSiteRepository;
use App\Domain\Content\SiteText;
use App\Domain\Content\SiteTextRepository;
use PHPUnit\Framework\TestCase;

final class MediaSweeperTest extends TestCase
{
    /** @var list<string> */
    private array $steps = [];

    public function testAFileIsStoredAndSweptUnderTheSameLock(): void
    {
        $media = $this->media();

        $media->whileStoring(function (): void { $this->steps[] = 'store'; });
        $media->sweep();

        self::assertSame(['begin', 'lock', 'store', 'commit', 'begin', 'lock', 'delete old.webp', 'commit'], $this->steps);
    }

    private function media(): MediaSweeper
    {
        $products = $this->createStub(ProductRepository::class);
        $products->method('lock')->willReturnCallback(function (): void { $this->steps[] = 'lock'; });
        $atomicChange = $this->createStub(AtomicChange::class);
        $atomicChange->method('apply')->willReturnCallback(function (callable $change): mixed {
            $this->steps[] = 'begin';
            $result = $change();
            $this->steps[] = 'commit';

            return $result;
        });
        $texts = $this->createStub(SiteTextRepository::class);
        $texts->method('current')->willReturn(SiteText::initial());
        $storage = $this->createStub(ArtworkStorage::class);
        $storage->method('files')->willReturn(['old.webp']);
        $storage->method('delete')->willReturnCallback(function (string $file): void { $this->steps[] = "delete {$file}"; });

        return new MediaSweeper($this->createStub(ArtworkRepository::class), $texts, $this->createStub(PublishedSiteRepository::class), $storage, $this->createStub(FontStorage::class), $products, $atomicChange);
    }
}
