<?php

declare(strict_types=1);

namespace App\Tests\Unit\Application\Content;

use App\Application\Content\Markdown;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class MarkdownTest extends TestCase
{
    /**
     * @param list<array<string, mixed>> $expected
     */
    #[DataProvider('trees')]
    public function testTheTextBecomesATreeOfNodes(string $text, array $expected): void
    {
        self::assertSame($expected, (new Markdown())->parse($text));
    }

    /** @return iterable<string, array{string, list<array<string, mixed>>}> */
    public static function trees(): iterable
    {
        $text = static fn (string $value): array => ['type' => 'text', 'text' => $value];
        $p = static fn (array ...$children): array => ['type' => 'paragraph', 'children' => $children];
        $link = static fn (string $href, string $label): array => ['type' => 'link', 'href' => $href, 'children' => [['type' => 'text', 'text' => $label]]];
        $heading = static fn (int $level, string $label): array => ['type' => 'heading', 'level' => $level, 'children' => [['type' => 'text', 'text' => $label]]];

        yield 'empty' => ['', []];
        yield 'a heading, a paragraph with a line break and a list' => [
            "## Who we are\nA small studio.\nIt draws ferns.\n\n- One\n- Two",
            [
                $heading(2, 'Who we are'),
                $p($text('A small studio.'), ['type' => 'br'], $text('It draws ferns.')),
                ['type' => 'list', 'ordered' => false, 'children' => [['type' => 'item', 'children' => [$text('One')]], ['type' => 'item', 'children' => [$text('Two')]]]],
            ],
        ];
        yield 'headings never go above h2 nor below h6' => [
            "# One\n## Two\n### Three\n###### Six\n####### Seven",
            [$heading(2, 'One'), $heading(2, 'Two'), $heading(3, 'Three'), $heading(6, 'Six'), $p($text('####### Seven'))],
        ];
        yield 'emphasis, strikethrough and code' => [
            '*a* **b** ~~c~~ `d`',
            [$p(['type' => 'em', 'children' => [$text('a')]], $text(' '), ['type' => 'strong', 'children' => [$text('b')]], $text(' '), ['type' => 'del', 'children' => [$text('c')]], $text(' '), ['type' => 'code', 'text' => 'd'])],
        ];
        yield 'raw HTML stays text' => [
            "<script>alert(1)</script>\n\nA <b>bold</b> word",
            [$p($text('<script>alert(1)</script>')), $p($text('A <b>bold</b> word'))],
        ];
        yield 'only https and mailto links are links' => [
            '[a](https://example.com/) [b](mailto:hi@example.com) [c](javascript:alert(1)) [d](http://example.com) [e](/contact) [f](data:text/html,x)',
            [$p($link('https://example.com/', 'a'), $text(' '), $link('mailto:hi@example.com', 'b'), $text(' c d e f'))],
        ];
        yield 'bare https addresses are links and bare http ones are not' => [
            'See https://example.com/x and http://example.com/y',
            [$p($text('See '), $link('https://example.com/x', 'https://example.com/x'), $text(' and http://example.com/y'))],
        ];
        yield 'an image shows its alternative text' => [
            '![A moss](https://example.com/moss.png)',
            [$p($text('A moss'))],
        ];
        yield 'an ordered list starts where it says and nests' => [
            "3. Three\n   - nested\n4. Four",
            [['type' => 'list', 'ordered' => true, 'start' => 3, 'children' => [
                ['type' => 'item', 'children' => [$text('Three'), ['type' => 'list', 'ordered' => false, 'children' => [['type' => 'item', 'children' => [$text('nested')]]]]]],
                ['type' => 'item', 'children' => [$text('Four')]],
            ]]],
        ];
        yield 'a loose list keeps its paragraphs' => [
            "- One\n\n- Two",
            [['type' => 'list', 'ordered' => false, 'children' => [['type' => 'item', 'children' => [$p($text('One'))]], ['type' => 'item', 'children' => [$p($text('Two'))]]]]],
        ];
        yield 'a quote, a code block and a rule' => [
            "> Quoted\n\n```\ncode\n```\n\n---",
            [['type' => 'blockquote', 'children' => [$p($text('Quoted'))]], ['type' => 'codeblock', 'text' => 'code'], ['type' => 'hr']],
        ];
        yield 'a table with aligned cells' => [
            "| A | B |\n| :-: | --- |\n| 1 | 2 |",
            [['type' => 'table', 'children' => [
                ['type' => 'row', 'children' => [['type' => 'cell', 'header' => true, 'align' => 'center', 'children' => [$text('A')]], ['type' => 'cell', 'header' => true, 'children' => [$text('B')]]]],
                ['type' => 'row', 'children' => [['type' => 'cell', 'header' => false, 'align' => 'center', 'children' => [$text('1')]], ['type' => 'cell', 'header' => false, 'children' => [$text('2')]]]],
            ]]],
        ];
    }

    public function testTheFirstParagraphSkipsAHeadingAndIsEmptyWithoutOne(): void
    {
        $markdown = new Markdown();

        self::assertSame([['type' => 'paragraph', 'children' => [['type' => 'text', 'text' => 'Hello.']]]], $markdown->firstParagraph("## About\n\nHello.\n\nBye."));
        self::assertSame([], $markdown->firstParagraph("## Only a heading\n\n- and a list"));
    }

    public function testThePlainTextHoldsNoMarkdownMark(): void
    {
        $text = "## Title\n\nA **bold** [link](https://example.com/) and `code`.\nNext line\n\n- one\n- two\n\n| A | B |\n| - | - |\n| 1 | 2 |";

        self::assertSame('Title A bold link and code. Next line one two A B 1 2', (new Markdown())->plain($text));
    }
}
