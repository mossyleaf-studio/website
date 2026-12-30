<?php

declare(strict_types=1);

namespace App\Storefront\Infrastructure\Serialization;

use App\Storefront\Application\ShopContentView;
use App\Storefront\Application\SiteSnapshots;
use App\Storefront\Application\SiteView;
use Symfony\Component\Serializer\Encoder\JsonEncode;
use Symfony\Component\Serializer\SerializerInterface;

final readonly class JsonSiteSnapshots implements SiteSnapshots
{
    private const int SAFE_IN_HTML = \JSON_HEX_TAG | \JSON_HEX_AMP | \JSON_HEX_APOS | \JSON_HEX_QUOT | \JSON_UNESCAPED_UNICODE | \JSON_UNESCAPED_SLASHES;

    public function __construct(private SerializerInterface $serializer)
    {
    }

    public function encode(SiteView $site): string
    {
        return $this->serializer->serialize($site, 'json', [JsonEncode::OPTIONS => self::SAFE_IN_HTML]);
    }

    public function encodeShop(ShopContentView $shop): string
    {
        return $this->serializer->serialize($shop, 'json', [JsonEncode::OPTIONS => self::SAFE_IN_HTML]);
    }

    public function decodeShop(string $content): ShopContentView
    {
        return $this->serializer->deserialize($content, ShopContentView::class, 'json');
    }

    public function decodeNote(string $content): array
    {
        /** @var array<string, mixed> $note */
        $note = json_decode($content, true, flags: \JSON_THROW_ON_ERROR);

        return $note;
    }
}
