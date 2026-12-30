<?php

declare(strict_types=1);

namespace App\Identity\Application\SignIn;

use App\Identity\Domain\Exception\AccessDenied;
use App\Identity\Domain\Exception\EmailAlreadyTaken;
use App\Identity\Domain\Exception\InvalidEmail;
use App\Identity\Domain\User;
use App\Identity\Domain\UserRepository;
use App\Shared\Application\Transaction;
use Mossyleaf\SignIn\Application\SignIn;
use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

final readonly class SignInHandler
{
    public function __construct(
        private UserRepository $users,
        private ClockInterface $clock,
        private Transaction $transaction,
        #[Autowire(env: 'OIDC_REQUIRED_GROUP')]
        private string $requiredGroup,
    ) {
    }

    public function __invoke(SignIn $command): User
    {
        if ('' !== $this->requiredGroup && !\in_array($this->requiredGroup, $command->groups, true)) {
            throw new AccessDenied();
        }

        $user = $this->users->findByAccountId($command->accountId) ?? $this->join($command);
        if (null !== $command->email) {
            $this->followEmail($user, $command->email);
        }
        $user->rename(self::displayName($command) ?? $user->displayName());
        $this->transaction->commit();

        return $user;
    }

    private function join(SignIn $command): User
    {
        $email = User::normalizeEmail($command->email ?? throw new InvalidEmail(''));
        if (null !== $this->users->findByEmail($email)) {
            throw new EmailAlreadyTaken($email);
        }

        $user = User::join($command->accountId, $email, self::displayName($command), $this->clock->now());
        $this->users->add($user);

        return $user;
    }

    private static function displayName(SignIn $command): ?string
    {
        return $command->name ?? $command->username;
    }

    private function followEmail(User $user, string $email): void
    {
        $email = User::normalizeEmail($email);
        if ($email === $user->email()) {
            return;
        }

        $holder = $this->users->findByEmail($email);
        if (null !== $holder && $holder !== $user) {
            throw new EmailAlreadyTaken($email);
        }
        $user->changeEmail($email);
    }
}
