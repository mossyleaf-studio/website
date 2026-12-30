<?php

declare(strict_types=1);

namespace App\Tests\Unit\Catalogue\Domain;

use App\Catalogue\Domain\Category;
use App\Shared\Domain\Exception\TextTooLong;
use App\Shared\Domain\Locale;
use App\Shared\Domain\Translation;
use PHPUnit\Framework\TestCase;

final class CategoryTest extends TestCase
{
    public function testACategoryIsLabelledInBothLanguages(): void
    {
        $category = Category::named('Prints', 0, 'prints');

        $category->relabel(Translation::of(' Art prints ', ' Affiches '));

        self::assertSame(['Art prints', 'Affiches'], [$category->labelIn(Locale::En), $category->labelIn(Locale::Fr)]);
    }

    public function testALabelOfSixtyCharactersIsAcceptedAndOneMoreIsRefused(): void
    {
        $category = Category::named('Prints', 0, 'prints');
        $category->relabel(Translation::of(str_repeat('é', Category::MAX_LABEL), ''));

        $this->expectException(TextTooLong::class);

        $category->relabel(Translation::of('', str_repeat('é', Category::MAX_LABEL + 1)));
    }
}
