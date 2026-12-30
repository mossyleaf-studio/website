<?php

declare(strict_types=1);

namespace App\Tests\Functional\Shared;

use App\Shared\Application\Media\MediaSweeper;
use App\Tests\Support\Json;
use App\Tests\Support\SharedFiles;
use App\Tests\Support\SignsInClient;
use Doctrine\DBAL\Connection;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\File\UploadedFile;

final class MediaSweepTest extends WebTestCase
{
    use SignsInClient;

    protected function tearDown(): void
    {
        SharedFiles::clear();
        parent::tearDown();
    }

    public function testTheDraftKeepsItsFilesWhenNothingWasEverPublished(): void
    {
        $client = self::signedInClient();
        [, $files] = self::fillTheDraft($client);

        self::sweepThroughADeletedArtwork($client);

        self::assertServed($client, $files, 200);
    }

    public function testThePublishedSiteKeepsItsFilesUntilTheNextPublication(): void
    {
        $client = self::signedInClient();
        [$artwork, $files] = self::fillTheDraft($client);
        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);
        self::assertResponseIsSuccessful();

        $client->jsonRequest('DELETE', "/api/admin/artworks/{$artwork}");
        $client->jsonRequest('DELETE', '/api/admin/logo');
        $client->jsonRequest('PUT', '/api/admin/texts/fonts/heading', ['family' => '']);
        $client->jsonRequest('PUT', '/api/admin/texts/fonts/body', ['family' => '']);
        self::assertResponseIsSuccessful();
        self::assertServed($client, $files, 200);

        $client->jsonRequest('POST', '/api/admin/publication', ['page' => 'note']);

        self::assertServed($client, $files, 404);
    }

    public function testAFileIsStoredUnderALockOnTheProductTable(): void
    {
        self::bootKernel();
        $connection = self::getContainer()->get(Connection::class);

        $locks = self::getContainer()->get(MediaSweeper::class)->whileStoring(static fn (): mixed => $connection->fetchOne("SELECT COUNT(*) FROM pg_locks WHERE pid = pg_backend_pid() AND relation = 'product'::regclass AND mode = 'ShareRowExclusiveLock'"));

        self::assertEquals(1, $locks);
    }

    /**
     * @return array{string, list<string>} the artwork and every file of the draft
     */
    private static function fillTheDraft(KernelBrowser $client): array
    {
        $artwork = self::upload($client, '/api/admin/artworks');
        $files = [
            Json::string($artwork, 'url'),
            Json::string(self::upload($client, '/api/admin/logo'), 'logo', 'url'),
        ];
        foreach (['heading' => 'Caveat', 'body' => 'Patrick Hand'] as $role => $family) {
            $client->jsonRequest('PUT', "/api/admin/texts/fonts/{$role}", ['family' => $family]);
            self::assertResponseIsSuccessful();
            $stylesheet = Json::string(Json::decode((string) $client->getResponse()->getContent()), "{$role}Font", 'stylesheet');
            array_push($files, $stylesheet, str_replace('.css', '-0.woff2', $stylesheet));
        }
        self::assertServed($client, $files, 200);

        return [Json::string($artwork, 'id'), $files];
    }

    private static function sweepThroughADeletedArtwork(KernelBrowser $client): void
    {
        $id = Json::string(self::upload($client, '/api/admin/artworks'), 'id');
        $client->jsonRequest('DELETE', "/api/admin/artworks/{$id}");
        self::assertResponseStatusCodeSame(204);
    }

    /**
     * @param list<string> $urls
     */
    private static function assertServed(KernelBrowser $client, array $urls, int $status): void
    {
        foreach ($urls as $url) {
            $client->request('GET', $url);
            self::assertResponseStatusCodeSame($status, $url);
        }
    }

    /**
     * @return array<mixed>
     */
    private static function upload(KernelBrowser $client, string $url): array
    {
        $copy = tempnam(sys_get_temp_dir(), 'media');
        self::assertIsString($copy);
        copy(\dirname(__DIR__, 2).'/Fixtures/large-fern.png', $copy);

        $client->request('POST', $url, files: ['image' => new UploadedFile($copy, 'fern.png', 'image/png', test: true)], server: ['HTTP_ACCEPT' => 'application/json']);
        self::assertResponseIsSuccessful();

        return Json::decode((string) $client->getResponse()->getContent());
    }
}
