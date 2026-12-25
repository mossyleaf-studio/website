<?php

declare(strict_types=1);

namespace App\Tests\Support;

final class Stamp
{
    public static function of(object $entity, string $property): ?\DateTimeImmutable
    {
        $stamp = new \ReflectionProperty($entity, $property)->getValue($entity);

        return $stamp instanceof \DateTimeImmutable ? $stamp : null;
    }
}
