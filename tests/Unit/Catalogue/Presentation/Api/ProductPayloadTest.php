<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Presentation\Api;

use App\Catalogue\Domain\Product;
use App\Catalogue\Presentation\Api\ProductPayload;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Validator\ConstraintViolationInterface;
use Symfony\Component\Validator\Context\ExecutionContextInterface;
use Symfony\Component\Validator\Validation;

final class ProductPayloadTest extends TestCase
{
    public function testEachLanguageWithAWrongLineOrTooManyCharactersIsRefusedOnItsField(): void
    {
        $long = 'a: '.str_repeat('é', Product::MAX_FACTS - 3);

        self::assertSame([], self::violations(new ProductPayload(facts: $long, factsFr: $long)));
        self::assertSame([['facts', 'text.too_long'], ['factsFr', 'text.too_long']], self::violations(new ProductPayload(facts: $long.'é', factsFr: $long.'é')));
        self::assertSame([['facts', 'facts.line'], ['factsFr', 'facts.line']], self::violations(new ProductPayload(facts: 'Frosted', factsFr: 'Givrée')));
    }

    public function testRightLinesBuildNoViolation(): void
    {
        $context = $this->createMock(ExecutionContextInterface::class);
        $context->expects(self::never())->method('buildViolation');

        (new ProductPayload(facts: 'Size: 6 cm'))->factsLines($context);
    }

    /**
     * @return list<array{string, string}>
     */
    private static function violations(ProductPayload $payload): array
    {
        $violations = Validation::createValidatorBuilder()->enableAttributeMapping()->getValidator()->validate($payload);

        return array_map(static fn (ConstraintViolationInterface $violation): array => [$violation->getPropertyPath(), $violation->getMessageTemplate()], [...$violations]);
    }
}
