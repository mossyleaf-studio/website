<?php

declare(strict_types=1);

namespace App\Tests\Support;

use Doctrine\Bundle\DoctrineBundle\DataCollector\DoctrineDataCollector;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Component\HttpKernel\KernelInterface;
use Symfony\Component\HttpKernel\Profiler\Profile;

trait CountsStatements
{
    /** @param array<array-key, mixed> $options */
    protected static function createKernel(array $options = []): KernelInterface
    {
        return parent::createKernel(['debug' => true] + $options);
    }

    private static function recordedStatements(KernelBrowser $client): int
    {
        self::assertTrue($client->getKernel()->isDebug(), 'only a debug kernel records statements');
        $profile = $client->getProfile();
        self::assertInstanceOf(Profile::class, $profile);
        $database = $profile->getCollector('db');
        self::assertInstanceOf(DoctrineDataCollector::class, $database);
        self::assertGreaterThan(0, $database->getQueryCount(), 'no statement was recorded');

        return $database->getQueryCount();
    }
}
