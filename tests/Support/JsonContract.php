<?php

declare(strict_types=1);

namespace App\Tests\Support;

use JsonSchema\Validator;
use PHPUnit\Framework\Assert;

final class JsonContract
{
    public static function assertValid(string $definition, string $json): void
    {
        $payload = json_decode($json, flags: \JSON_THROW_ON_ERROR);
        $validator = new Validator();
        $validator->validate($payload, (object) ['$ref' => 'file://'.__DIR__.'/../Fixtures/website/contract.schema.json#/definitions/'.$definition]);

        Assert::assertSame([], array_map(
            static fn (mixed $error): string => \sprintf('%s: %s', Json::string($error, 'pointer'), Json::string($error, 'message')),
            $validator->getErrors(),
        ), 'the payload does not follow '.$definition);
    }
}
