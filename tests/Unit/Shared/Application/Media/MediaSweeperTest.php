<?php

declare(strict_types=1);

namespace App\Tests\Unit\Shared\Application\Media;

use App\Shared\Application\AtomicChange;
use App\Shared\Application\Media\FilesInUse;
use App\Shared\Application\Media\FontStorage;
use App\Shared\Application\Media\ImageStorage;
use App\Shared\Application\Media\MediaLock;
use App\Shared\Application\Media\MediaSweeper;
use PHPUnit\Framework\TestCase;

final class MediaSweeperTest extends TestCase
{
    /** @var list<string> */
    private array $steps = [];

    public function testAFileIsStoredAndSweptUnderTheSameLock(): void
    {
        $media = $this->media($this->source(['used.webp']));

        $media->whileStoring(function (): void { $this->steps[] = 'store'; });
        $media->sweep();

        self::assertSame(['begin', 'lock', 'store', 'commit', 'begin', 'lock', 'delete old.webp', 'delete old.css', 'commit'], $this->steps);
    }

    public function testNothingIsDeletedWhenASourceCannotSayWhatItNeeds(): void
    {
        $broken = $this->createStub(FilesInUse::class);
        $broken->method('files')->willThrowException(new \RuntimeException('no database'));
        $media = $this->media($this->source([]), $broken);

        try {
            $media->sweep();
            self::fail('The sweep went on without one of its sources.');
        } catch (\RuntimeException) {
            self::assertSame(['begin', 'lock'], $this->steps);
        }
    }

    /** @param list<string> $files */
    private function source(array $files): FilesInUse
    {
        $source = $this->createStub(FilesInUse::class);
        $source->method('files')->willReturn($files);

        return $source;
    }

    private function media(FilesInUse ...$sources): MediaSweeper
    {
        $lock = $this->createStub(MediaLock::class);
        $lock->method('acquire')->willReturnCallback(function (): void { $this->steps[] = 'lock'; });
        $atomicChange = $this->createStub(AtomicChange::class);
        $atomicChange->method('apply')->willReturnCallback(function (callable $change): mixed {
            $this->steps[] = 'begin';
            $result = $change();
            $this->steps[] = 'commit';

            return $result;
        });
        $storage = $this->createStub(ImageStorage::class);
        $storage->method('files')->willReturn(['used.webp', 'old.webp']);
        $storage->method('delete')->willReturnCallback(function (string $file): void { $this->steps[] = "delete {$file}"; });
        $fonts = $this->createStub(FontStorage::class);
        $fonts->method('files')->willReturn(['old.css']);
        $fonts->method('delete')->willReturnCallback(function (string $file): void { $this->steps[] = "delete {$file}"; });

        return new MediaSweeper($storage, $fonts, $sources, $lock, $atomicChange);
    }
}
