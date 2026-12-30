<?php

declare(strict_types=1);

namespace App\Shared\Application\Media;

use App\Shared\Application\AtomicChange;
use Symfony\Component\DependencyInjection\Attribute\AutowireIterator;

final readonly class MediaSweeper
{
    /** @param iterable<FilesInUse> $sources */
    public function __construct(
        private ImageStorage $storage,
        private FontStorage $fonts,
        #[AutowireIterator(FilesInUse::class)]
        private iterable $sources,
        private MediaLock $lock,
        private AtomicChange $atomicChange,
    ) {
    }

    /**
     * @template T
     *
     * @param callable(): T $store
     *
     * @return T
     */
    public function whileStoring(callable $store): mixed
    {
        return $this->atomicChange->apply(function () use ($store): mixed {
            $this->lock->acquire();

            return $store();
        });
    }

    public function sweep(): void
    {
        $this->whileStoring($this->deleteUnused(...));
    }

    private function deleteUnused(): void
    {
        $kept = [];
        foreach ($this->sources as $source) {
            $kept = [...$kept, ...$source->files()];
        }

        foreach (array_diff($this->storage->files(), $kept) as $file) {
            $this->storage->delete($file);
        }
        foreach (array_diff($this->fonts->files(), $kept) as $file) {
            $this->fonts->delete($file);
        }
    }
}
