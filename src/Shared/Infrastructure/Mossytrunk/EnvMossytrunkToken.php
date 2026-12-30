<?php

declare(strict_types=1);

namespace App\Shared\Infrastructure\Mossytrunk;

use App\Shared\Application\MossytrunkToken;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class EnvMossytrunkToken implements MossytrunkToken
{
    private const int MIN_LENGTH = 32;

    public function __construct(
        #[\SensitiveParameter]
        #[Autowire(env: 'default::MOSSYTRUNK_TOKEN')]
        private ?string $token,
    ) {
    }

    public function isUsable(): bool
    {
        return \strlen((string) $this->token) >= self::MIN_LENGTH;
    }

    public function matches(#[\SensitiveParameter] string $candidate): bool
    {
        return $this->isUsable() && hash_equals((string) $this->token, $candidate);
    }
}
