<?php

declare(strict_types=1);

namespace App\Tests\Functional\Shared\Presentation\Api;

use App\Shared\Infrastructure\Github\GithubReleases;
use App\Tests\Support\FakeGithub;
use App\Tests\Support\Json;
use App\Tests\Support\SignsInClient;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Contracts\Cache\CacheInterface;

final class ChangelogApiTest extends WebTestCase
{
    use SignsInClient;

    protected function tearDown(): void
    {
        FakeGithub::$down = false;
        parent::tearDown();
    }

    public function testTheReleasesComeWithTheirParsedNotes(): void
    {
        $client = self::signedInClient();
        self::forgetReleases();

        $client->jsonRequest('GET', '/api/admin/changelog');

        self::assertResponseIsSuccessful();
        $changelog = Json::decode((string) $client->getResponse()->getContent());
        self::assertTrue(Json::at($changelog, 'available'));
        self::assertSame('v2030.01.15.0900', Json::string($changelog, 'releases', 0, 'tag'));
        self::assertSame('2030-01-15T09:00:00Z', Json::string($changelog, 'releases', 0, 'publishedAt'));
        self::assertEquals(['scope' => 'orders', 'subject' => 'Ship the order check', 'pullRequest' => 12], Json::at($changelog, 'releases', 0, 'sections', 0, 'items', 0));
        self::assertSame([], Json::at($changelog, 'releases', 2, 'sections'));
    }

    public function testAFailingGithubIsReportedAsUnavailable(): void
    {
        $client = self::signedInClient();
        self::forgetReleases();
        FakeGithub::$down = true;

        $client->jsonRequest('GET', '/api/admin/changelog');

        self::assertResponseIsSuccessful();
        self::assertEquals(['available' => false, 'releases' => []], Json::decode((string) $client->getResponse()->getContent()));
    }

    private static function forgetReleases(): void
    {
        self::getContainer()->get(CacheInterface::class)->delete(GithubReleases::CACHE_KEY);
    }
}
