<?php

declare(strict_types=1);

namespace App\Application\Content;

use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\Autolink\AutolinkExtension;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\CommonMark\Node\Block\BlockQuote;
use League\CommonMark\Extension\CommonMark\Node\Block\FencedCode;
use League\CommonMark\Extension\CommonMark\Node\Block\Heading;
use League\CommonMark\Extension\CommonMark\Node\Block\HtmlBlock;
use League\CommonMark\Extension\CommonMark\Node\Block\IndentedCode;
use League\CommonMark\Extension\CommonMark\Node\Block\ListBlock;
use League\CommonMark\Extension\CommonMark\Node\Block\ListItem;
use League\CommonMark\Extension\CommonMark\Node\Block\ThematicBreak;
use League\CommonMark\Extension\CommonMark\Node\Inline\Code;
use League\CommonMark\Extension\CommonMark\Node\Inline\Emphasis;
use League\CommonMark\Extension\CommonMark\Node\Inline\HtmlInline;
use League\CommonMark\Extension\CommonMark\Node\Inline\Image;
use League\CommonMark\Extension\CommonMark\Node\Inline\Link;
use League\CommonMark\Extension\CommonMark\Node\Inline\Strong;
use League\CommonMark\Extension\Strikethrough\Strikethrough;
use League\CommonMark\Extension\Strikethrough\StrikethroughExtension;
use League\CommonMark\Extension\Table\Table;
use League\CommonMark\Extension\Table\TableCell;
use League\CommonMark\Extension\Table\TableExtension;
use League\CommonMark\Extension\Table\TableRow;
use League\CommonMark\Node\Block\Paragraph;
use League\CommonMark\Node\Inline\Newline;
use League\CommonMark\Node\Inline\Text;
use League\CommonMark\Node\Node;
use League\CommonMark\Parser\MarkdownParser;

/**
 * @phpstan-type Tree array{type: string, text?: string, href?: string, level?: int, ordered?: bool, start?: int, header?: bool, align?: string, children?: list<mixed>}
 */
final readonly class Markdown
{
    private const array CONTAINERS = [
        Paragraph::class => 'paragraph',
        BlockQuote::class => 'blockquote',
        Emphasis::class => 'em',
        Strong::class => 'strong',
        Strikethrough::class => 'del',
        TableRow::class => 'row',
    ];
    private const array INLINE = ['text', 'code', 'em', 'strong', 'del', 'link'];
    private const string SAFE_LINK = '/^(https:\/\/|mailto:)/i';
    private const int FIRST_HEADING = 2;
    private const int LAST_HEADING = 6;

    private MarkdownParser $parser;

    public function __construct()
    {
        $environment = new Environment([
            'max_nesting_level' => 8,
            'max_delimiters_per_line' => 100,
            'autolink' => ['allowed_protocols' => ['https'], 'default_protocol' => 'https'],
        ]);
        $environment->addExtension(new CommonMarkCoreExtension());
        $environment->addExtension(new AutolinkExtension());
        $environment->addExtension(new StrikethroughExtension());
        $environment->addExtension(new TableExtension());
        $this->parser = new MarkdownParser($environment);
    }

    /** @return list<Tree> */
    public function parse(string $text): array
    {
        return $this->children($this->parser->parse($text));
    }

    /** @return list<Tree> */
    public function firstParagraph(string $text): array
    {
        $paragraph = array_find($this->parse($text), static fn (array $node): bool => 'paragraph' === $node['type']);

        return null === $paragraph ? [] : [$paragraph];
    }

    public function plain(string $text): string
    {
        $plain = '';
        $tree = $this->parse($text);
        array_walk_recursive($tree, static function (mixed $value, string|int $key) use (&$plain): void {
            if ('text' === $key && \is_string($value)) {
                $plain .= $value;
            } elseif ('type' === $key && !\in_array($value, self::INLINE, true)) {
                $plain .= ' ';
            }
        });

        return trim((string) preg_replace('/\s+/u', ' ', $plain));
    }

    /** @return list<Tree> */
    private function children(Node $parent): array
    {
        $nodes = [];
        foreach ($parent->children() as $child) {
            foreach ($this->map($child) as $node) {
                $last = array_key_last($nodes);
                if ('text' === $node['type'] && null !== $last && 'text' === $nodes[$last]['type']) {
                    $nodes[$last]['text'] = ($nodes[$last]['text'] ?? '').($node['text'] ?? '');
                } else {
                    $nodes[] = $node;
                }
            }
        }

        return $nodes;
    }

    /** @return list<Tree> */
    private function map(Node $node): array
    {
        return $this->container($node) ?? $this->inline($node) ?? $this->block($node) ?? $this->children($node);
    }

    /** @return ?list<Tree> */
    private function container(Node $node): ?array
    {
        $type = self::CONTAINERS[$node::class] ?? null;

        return null === $type ? null : [['type' => $type, 'children' => $this->children($node)]];
    }

    /** @return ?list<Tree> */
    private function inline(Node $node): ?array
    {
        return match (true) {
            $node instanceof Text, $node instanceof HtmlInline => [['type' => 'text', 'text' => $node->getLiteral()]],
            $node instanceof Newline => [['type' => 'br']],
            $node instanceof Code => [['type' => 'code', 'text' => $node->getLiteral()]],
            $node instanceof Link => $this->link($node),
            $node instanceof Image => $this->children($node),
            default => null,
        };
    }

    /** @return ?list<Tree> */
    private function block(Node $node): ?array
    {
        return match (true) {
            $node instanceof Heading => [['type' => 'heading', 'level' => min(self::LAST_HEADING, max(self::FIRST_HEADING, $node->getLevel())), 'children' => $this->children($node)]],
            $node instanceof ListBlock => $this->list($node),
            $node instanceof ListItem => $this->item($node),
            $node instanceof FencedCode, $node instanceof IndentedCode => [['type' => 'codeblock', 'text' => rtrim($node->getLiteral(), "\n")]],
            $node instanceof HtmlBlock => [['type' => 'paragraph', 'children' => $this->lines(rtrim($node->getLiteral()))]],
            $node instanceof ThematicBreak => [['type' => 'hr']],
            $node instanceof Table => [['type' => 'table', 'children' => $this->children($node)]],
            $node instanceof TableCell => $this->cell($node),
            default => null,
        };
    }

    /** @return list<Tree> */
    private function link(Link $node): array
    {
        $children = $this->children($node);

        return 1 === preg_match(self::SAFE_LINK, $node->getUrl()) ? [['type' => 'link', 'href' => $node->getUrl(), 'children' => $children]] : $children;
    }

    /** @return list<Tree> */
    private function list(ListBlock $node): array
    {
        $data = $node->getListData();
        $ordered = ListBlock::TYPE_ORDERED === $data->type;
        $start = $data->start ?? 1;

        return [['type' => 'list', 'ordered' => $ordered, ...($ordered && 1 !== $start ? ['start' => $start] : []), 'children' => $this->children($node)]];
    }

    /** @return list<Tree> */
    private function item(ListItem $node): array
    {
        $parent = $node->parent();
        $tight = $parent instanceof ListBlock && $parent->isTight();
        $children = [];
        foreach ($node->children() as $child) {
            array_push($children, ...($tight && $child instanceof Paragraph ? $this->children($child) : $this->map($child)));
        }

        return [['type' => 'item', 'children' => $children]];
    }

    /** @return list<Tree> */
    private function cell(TableCell $node): array
    {
        $align = $node->getAlign();

        return [['type' => 'cell', 'header' => TableCell::TYPE_HEADER === $node->getType(), ...(null === $align ? [] : ['align' => $align]), 'children' => $this->children($node)]];
    }

    /** @return list<Tree> */
    private function lines(string $text): array
    {
        $nodes = [];
        foreach (explode("\n", $text) as $index => $line) {
            if ($index > 0) {
                $nodes[] = ['type' => 'br'];
            }
            $nodes[] = ['type' => 'text', 'text' => $line];
        }

        return $nodes;
    }
}
