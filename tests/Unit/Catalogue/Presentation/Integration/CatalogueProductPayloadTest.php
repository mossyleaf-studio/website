<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Presentation\Integration;

use App\Catalogue\Domain\Product;
use App\Catalogue\Presentation\Integration\CatalogueProductPayload;
use App\Catalogue\Presentation\Integration\CatalogueVariantPayload;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Validator\ConstraintViolationInterface;
use Symfony\Component\Validator\Validation;

final class CatalogueProductPayloadTest extends TestCase
{
    private const string PRINTS = '01JD3K7Q0000000000000000A0';

    /**
     * @return iterable<string, array{mixed}>
     */
    public static function acceptedCategories(): iterable
    {
        yield 'a name' => ['Prints'];
        yield 'an id and a name' => [['id' => self::PRINTS, 'name' => 'Prints']];
    }

    #[DataProvider('acceptedCategories')]
    public function testACategoryIsANameOrAnIdAndAName(mixed $category): void
    {
        self::assertSame([], self::paths($category));
    }

    /**
     * @return iterable<string, array{mixed}>
     */
    public static function malformedCategories(): iterable
    {
        yield 'nothing' => [null];
        yield 'a number' => [5];
        yield 'a list' => [['Prints']];
        yield 'no id' => [['name' => 'Prints']];
        yield 'an id that is not a ULID' => [['id' => 'prints', 'name' => 'Prints']];
        yield 'no name' => [['id' => self::PRINTS]];
        yield 'a name that is not a text' => [['id' => self::PRINTS, 'name' => 5]];
    }

    #[DataProvider('malformedCategories')]
    public function testAMalformedCategoryIsRefusedByItsPropertyPath(mixed $category): void
    {
        self::assertSame(['category'], self::paths($category));
    }

    public function testAVariantPriceHasTheLimitOfAProductPrice(): void
    {
        self::assertSame([], self::paths('Prints', new CatalogueVariantPayload('PRT-FOX', 1, price: Product::MAX_PRICE)));
        self::assertSame(['variants[0].price'], self::paths('Prints', new CatalogueVariantPayload('PRT-FOX', 1, price: Product::MAX_PRICE + 1)));
    }

    /** @return list<string> */
    private static function paths(mixed $category, CatalogueVariantPayload $variant = new CatalogueVariantPayload('PRT-FOX', 1)): array
    {
        $payload = new CatalogueProductPayload('01JD3K7Q0000000000000000F0', 'PRT-FOX', 'Fox', $category, 'Prints Fox', 1500, [$variant]);
        $validator = Validation::createValidatorBuilder()->enableAttributeMapping()->getValidator();

        return array_values(array_map(static fn (ConstraintViolationInterface $violation): string => $violation->getPropertyPath(), iterator_to_array($validator->validate($payload))));
    }
}
