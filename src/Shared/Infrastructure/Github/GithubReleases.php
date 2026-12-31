<?php

declare(strict_types=1);

namespace App\Shared\Infrastructure\Github;

use App\Shared\Application\Changelog\PublishedReleases;
use App\Shared\Application\Changelog\Release;
use Symfony\Contracts\Cache\CacheInterface;
use Symfony\Contracts\Cache\ItemInterface;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

final readonly class GithubReleases implements PublishedReleases
{
    public const string URL = 'https://api.github.com/repos/mossyleaf-studio/website/releases?per_page=30';
    public const string CACHE_KEY = 'github.releases';
    private const int TTL = 3600;
    private const int FAILURE_TTL = 60;
    private const int TIME_LIMIT = 2;

    public function __construct(
        private HttpClientInterface $client,
        private CacheInterface $cache,
    ) {
    }

    public function latest(): ?array
    {
        return $this->cache->get(self::CACHE_KEY, function (ItemInterface $item): ?array {
            try {
                $releases = $this->fetch();
            } catch (ExceptionInterface|\UnexpectedValueException) {
                $item->expiresAfter(self::FAILURE_TTL);

                return null;
            }
            $item->expiresAfter(self::TTL);

            return $releases;
        });
    }

    /**
     * @return list<Release>
     */
    private function fetch(): array
    {
        $response = $this->client->request('GET', self::URL, [
            'headers' => ['Accept' => 'application/vnd.github+json', 'User-Agent' => 'mossyleaf.studio'],
            'max_redirects' => 0,
            'timeout' => self::TIME_LIMIT,
            'max_duration' => self::TIME_LIMIT,
        ]);
        if (200 !== $response->getStatusCode()) {
            throw new \UnexpectedValueException('releases unavailable');
        }
        $payload = json_decode($response->getContent());
        if (!\is_array($payload)) {
            throw new \UnexpectedValueException('releases unreadable');
        }

        return array_values(array_map(self::release(...), $payload));
    }

    private static function release(mixed $entry): Release
    {
        $fields = $entry instanceof \stdClass ? (array) $entry : [];
        $tag = $fields['tag_name'] ?? null;
        $publishedAt = $fields['published_at'] ?? null;
        if (!\is_string($tag) || '' === $tag || !\is_string($publishedAt) || false === strtotime($publishedAt)) {
            throw new \UnexpectedValueException('releases unreadable');
        }
        $body = $fields['body'] ?? null;

        return new Release($tag, $publishedAt, \is_string($body) ? $body : '');
    }
}
