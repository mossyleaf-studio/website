<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Domain;

use App\Catalogue\Domain\ProductFacts;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class ProductFactsTest extends TestCase
{
    public function testEachLineIsARowSplitAtItsFirstColonWithoutTheSpacesAroundIt(): void
    {
        self::assertSame(
            [['label' => 'Size', 'value' => '10:15'], ['label' => 'Finition', 'value' => 'givrée'], ['label' => 'Papier', 'value' => '300 g']],
            ProductFacts::rows("Size: 10:15\r\n\n \u{a0}\u{202f}\nFinition\u{a0}: givrée\u{a0}\r\u{202f}Papier\u{202f}:300 g"),
        );
        self::assertSame([], ProductFacts::rows(''));
        self::assertNull(ProductFacts::firstWrongLine("\nSize: 6 cm\n \u{a0}"));
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function wrongLines(): iterable
    {
        yield 'no colon' => ['Frosted'];
        yield 'no label' => [': frosted'];
        yield 'no value' => ['Finish:'];
        yield 'a label of non-breaking spaces' => ["\u{a0}\u{202f}: frosted"];
        yield 'a value of non-breaking spaces' => ["Finish:\u{a0}\u{202f}"];
    }

    #[DataProvider('wrongLines')]
    public function testTheFirstWrongLineIsNamedWithItsNumberInTheField(string $line): void
    {
        self::assertSame(['number' => 3, 'text' => mb_trim($line)], ProductFacts::firstWrongLine("Size: 6 cm\r\n\r\n{$line}\nalso wrong"));
    }
}
