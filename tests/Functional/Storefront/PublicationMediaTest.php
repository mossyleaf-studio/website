<?php

declare(strict_types=1);

namespace App\Tests\Functional\Storefront;

use App\Content\Application\DraftFiles;
use App\Content\Domain\Artwork;
use App\Content\Domain\ArtworkRepository;
use App\Content\Domain\LinkRepository;
use App\Content\Domain\Logo;
use App\Content\Domain\SiteText;
use App\Content\Domain\SiteTextRepository;
use App\Shared\Application\Media\ImageResizer;
use App\Shared\Application\Media\ImageStorage;
use App\Shared\Application\Media\MediaSweeper;
use App\Storefront\Application\PublishedSiteFiles;
use App\Storefront\Application\StorefrontQueries;
use App\Storefront\Domain\PublicPage;
use App\Storefront\Domain\PublishedSite;
use App\Storefront\Domain\PublishedSiteRepository;
use App\Tests\Support\SharedFiles;
use App\Tests\Support\SignsInClient;
use Doctrine\DBAL\Connection;
use Doctrine\ORM\EntityManagerInterface;
use Psr\Clock\ClockInterface;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\Clock;
use Symfony\Component\Uid\Ulid;

final class PublicationMediaTest extends WebTestCase
{
    use SignsInClient;

    protected function tearDown(): void
    {
        SharedFiles::clear();
        parent::tearDown();
    }

    public function testAnArtworkDeletedWhileThePublicationRunsKeepsItsFile(): void
    {
        $client = self::signedInClient();
        $container = self::getContainer();
        $id = new Ulid();
        $image = $container->get(ImageResizer::class)->resize(\dirname(__DIR__, 2).'/Fixtures/large-fern.png');
        $file = $container->get(ImageStorage::class)->store($id, $image);
        $container->get(ArtworkRepository::class)->add(Artwork::upload($id, $file, $image->width, $image->height, '', 1, Clock::get()->now()));
        $container->get(EntityManagerInterface::class)->flush();

        $clock = new class($id) implements ClockInterface {
            public bool $cleanUpWaits = false;
            public ?\Closure $pause = null;

            public function __construct(public readonly Ulid $artwork)
            {
            }

            public function now(): \DateTimeImmutable
            {
                $pause = $this->pause;
                $this->pause = null;
                $pause?->__invoke();

                return new \DateTimeImmutable();
            }
        };
        $clock->pause = static function () use ($container, $clock): void {
            $artworks = $container->get(ArtworkRepository::class);
            $artworks->remove($artworks->get($clock->artwork));
            $container->get(EntityManagerInterface::class)->flush();
            $clock->cleanUpWaits = (bool) $container->get(Connection::class)->fetchOne("SELECT COUNT(*) FROM pg_locks WHERE pid = pg_backend_pid() AND relation = 'product'::regclass AND mode = 'ShareRowExclusiveLock'");
            if (!$clock->cleanUpWaits) {
                $container->get(MediaSweeper::class)->sweep();
            }
        };
        $container->set('clock', $clock);

        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        self::assertResponseIsSuccessful();
        self::assertNull($clock->pause, 'The publication was never paused.');
        if ($clock->cleanUpWaits) {
            $container->get(MediaSweeper::class)->sweep();
        }

        $client->request('GET', "/media/artworks/{$file}");
        self::assertResponseIsSuccessful();
    }

    public function testALogoRemovedWhileThePublicationReadsTheDraftKeepsItsFile(): void
    {
        $client = self::signedInClient();
        $container = self::getContainer();
        $id = new Ulid();
        $image = $container->get(ImageResizer::class)->resize(\dirname(__DIR__, 2).'/Fixtures/large-fern.png');
        $file = $container->get(ImageStorage::class)->store($id, $image);
        $text = SiteText::initial();
        $text->useLogo(new Logo($file, $image->width, $image->height));
        $container->get(SiteTextRepository::class)->save($text);
        $container->get(EntityManagerInterface::class)->flush();

        $removals = 0;
        $links = self::createStub(LinkRepository::class);
        $links->method('all')->willReturnCallback(static function () use ($container, &$removals): array {
            if (0 === $removals) {
                $removals = $container->get(Connection::class)->executeStatement('UPDATE site_text SET logo_file = NULL, logo_width = NULL, logo_height = NULL');
            }

            return [];
        });
        $container->set(LinkRepository::class, $links);

        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        self::assertResponseIsSuccessful();
        self::assertSame(1, $removals, 'The logo was never removed.');
        self::assertSame($file, $container->get(StorefrontQueries::class)->publicLogoFile());

        $client->request('GET', ImageStorage::URL_PREFIX.$file);
        self::assertResponseIsSuccessful();
    }

    public function testACleanUpKeepsWhatIsSavedNowNotWhatItsRequestLoadedEarlier(): void
    {
        self::bootKernel();
        $container = self::getContainer();
        $texts = $container->get(SiteTextRepository::class);
        $published = $container->get(PublishedSiteRepository::class);
        $texts->save(SiteText::initial());
        $published->add(PublishedSite::first('{}', '{}', ['before.webp'], PublicPage::Note, 'Louis', Clock::get()->now()));
        $container->get(EntityManagerInterface::class)->flush();
        $draftFiles = $container->get(DraftFiles::class);
        $publishedFiles = $container->get(PublishedSiteFiles::class);
        $texts->current();
        $published->current();

        $connection = $container->get(Connection::class);
        $connection->executeStatement("UPDATE site_text SET logo_file = 'uploaded.webp', logo_width = 1, logo_height = 1");
        $connection->executeStatement("UPDATE published_site SET files = '[\"after.webp\"]'");

        self::assertContains('uploaded.webp', $draftFiles->files());
        self::assertSame(['after.webp'], $publishedFiles->files());
    }
}
