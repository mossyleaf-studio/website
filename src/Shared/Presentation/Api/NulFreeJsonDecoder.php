<?php

declare(strict_types=1);

namespace App\Shared\Presentation\Api;

use Symfony\Component\DependencyInjection\Attribute\AutoconfigureTag;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\Serializer\Encoder\DecoderInterface;

#[AutoconfigureTag('serializer.encoder', ['priority' => 1])]
final readonly class NulFreeJsonDecoder implements DecoderInterface
{
    public function __construct(
        #[Autowire(service: 'serializer.encoder.json')]
        private DecoderInterface $json,
    ) {
    }

    public function decode(string $data, string $format, array $context = []): mixed
    {
        $decoded = [$this->json->decode($data, $format, $context)];
        array_walk_recursive($decoded, static function (mixed &$value): void {
            $value = \is_string($value) ? str_replace("\0", '', $value) : $value;
        });

        return $decoded[0];
    }

    public function supportsDecoding(string $format): bool
    {
        return 'json' === $format;
    }
}
