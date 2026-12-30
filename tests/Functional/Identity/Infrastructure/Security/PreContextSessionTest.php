<?php

declare(strict_types=1);

namespace App\Tests\Functional\Identity\Infrastructure\Security;

use App\Identity\Infrastructure\Security\SecurityUser;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\Attributes\Test;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Uid\Ulid;

final class PreContextSessionTest extends KernelTestCase
{
    #[Test]
    #[RunInSeparateProcess]
    public function aSessionStoredUnderTheOldClassNameStillSignsTheUserIn(): void
    {
        self::bootKernel();
        $id = (string) new Ulid();
        $old = 'App\\Infrastructure\\Security\\SecurityUser';
        $payload = \sprintf(
            'O:%d:"%s":3:{s:2:"id";s:26:"%s";s:5:"email";s:7:"a@b.com";s:11:"displayName";s:1:"A";}',
            \strlen($old),
            $old,
            $id,
        );

        $user = unserialize($payload);

        self::assertInstanceOf(SecurityUser::class, $user);
        self::assertSame('a@b.com', $user->email);
    }
}
