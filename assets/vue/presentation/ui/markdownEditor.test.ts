import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { isSafeLink, markdownManager } from './markdownEditor.ts';

const manager = markdownManager();
const round = (text: string) => manager.serialize(manager.parse(text));

const CASES: Record<string, [string, string]> = {
    'headings, a line break and a list': ['## Who we are\nA small studio.\nIt draws ferns.\n\n- One\n- Two', '## Who we are\n\nA small studio.  \nIt draws ferns.\n\n- One\n- Two'],
    'every heading level': ['# One\n## Two\n### Three\n###### Six', '# One\n\n## Two\n\n### Three\n\n###### Six'],
    'emphasis, strikethrough and code': ['*a* **b** ~~c~~ `d`', '*a* **b** ~~c~~ `d`'],
    'raw HTML stays text': ['<script>alert(1)</script>\n\nA <b>bold</b> word\n\n<div>\n*x*\n</div>', '&lt;script&gt;alert(1)&lt;/script&gt;\n\nA &lt;b&gt;bold&lt;/b&gt; word\n\n&lt;div&gt;  \n\\*x\\*  \n&lt;/div&gt;'],
    'links': ['[a](https://example.com/) [b](mailto:hi@example.com)', '[a](https://example.com/) [b](mailto:hi@example.com)'],
    'an ordered list that starts at three and nests': ['3. Three\n   - nested\n4. Four', '3. Three\n   - nested\n4. Four'],
    'a quote, a code block and a rule': ['> Quoted\n\n```\ncode <b> # x\n```\n\n---', '> Quoted\n\n```\ncode <b> # x\n```\n\n***'],
    'a table': ['| A | B |\n| :-: | --- |\n| 1 | 2 |', '| A   | B   |\n| :---: | --- |\n| 1   | 2   |'],
    'literal marks and angle brackets': ['\\* star \\_ under \\# hash \\< lt \\> gt 2 * 3 * 4', '\\* star \\_ under # hash &lt; lt &gt; gt 2 \\* 3 \\* 4'],
    'line starts that would turn into blocks': ['\\# a\n\n\\- b\n\n1\\. c\n\nd\n\\=== e', '\\# a\n\n\\- b\n\n1\\. c\n\nd  \n\\=== e'],
    'blank lines are not kept': ['a\n\n\n\nb', 'a\n\nb'],
    'nothing': ['', ''],
    'named entities are text like on the site': ['&copy; 2026 caf&eacute; &amp;lt; &lt;b&gt;', '© 2026 café &amp;lt; &lt;b&gt;'],
    'a www address is an https link': ['www.example.com', '[www.example.com](https://www.example.com)'],
    'task marks stay text': ['- [ ] todo\n- [x] done', '- \\[ \\] todo\n- \\[x\\] done'],
    'an image shows its alternative text': ['![A moss](https://example.com/moss.png)', 'A moss'],
    'a list item that starts with a code block': ['- ```\n  code\n  ```', '- ```\n  code\n  ```'],
    'a list item that starts with a quote and one with a list': ['- > q\n- - nested', '- > q\n- - nested'],
    'a code block that holds a fence': ['````\n```\nx\n```\n````', '````\n```\nx\n```\n````'],
    'a rule under a list item': ['- a\n  ***\n  b', '- a\n  ***\n  b'],
};

describe('the Markdown the editor writes', () => {
    it.each(Object.entries(CASES))('%s', (_name, [input, expected]) => {
        expect(round(input)).toBe(expected);
    });

    it.each(Object.entries(CASES))('%s reads back as the same document', (_name, [input]) => {
        expect(manager.parse(round(input))).toEqual(manager.parse(input));
    });
});

describe('addresses that need encoding', () => {
    it.each([
        ['[x](<https://example.com/a b>)', '[x](https://example.com/a%20b)'],
        ['[y](https://example.com/a_(b))', '[y](https://example.com/a_%28b%29)'],
        ['[m](<mailto:a@b.c?subject=Hello world>)', '[m](mailto:a@b.c?subject=Hello%20world)'],
    ])('%s', (input, expected) => {
        expect(round(input)).toBe(expected);
        expect(round(expected)).toBe(expected);
    });
});

describe('links', () => {
    it.each([
        ['https://example.com/', true],
        ['HTTPS://example.com/', true],
        ['mailto:hi@example.com', true],
        [' https://example.com/ ', true],
        ['http://example.com/', false],
        ['javascript:alert(1)', false],
        ['/contact', false],
        ['data:text/html,x', false],
    ])('%s is allowed: %s', (value, allowed) => {
        expect(isSafeLink(value)).toBe(allowed);
    });
});

describe('a document being edited', () => {
    const paragraph = (text: string): JSONContent => ({ type: 'paragraph', ...(text ? { content: [{ type: 'text', text }] } : {}) });
    const item = (text: string): JSONContent => ({ type: 'listItem', content: [paragraph(text)] });

    it('writes an empty list item and an empty table cell without failing', () => {
        const list = { type: 'bulletList', content: [item('one'), item('')] };
        const cell = { type: 'tableCell', attrs: {}, content: [paragraph('')] };
        const table = { type: 'table', content: [{ type: 'tableRow', content: [{ ...cell, type: 'tableHeader' }] }, { type: 'tableRow', content: [cell] }] };

        expect(() => manager.serialize({ type: 'doc', content: [list, table] })).not.toThrow();
        expect(manager.serialize({ type: 'doc', content: [paragraph('a'), paragraph(''), paragraph('b')] })).toBe('a\n\nb');
    });

    const text = (value: string, ...marks: string[]): JSONContent => ({ type: 'text', text: value, ...(marks.length ? { marks: marks.map((type) => ({ type })) } : {}) });
    const doc = (...content: JSONContent[]): JSONContent => ({ type: 'doc', content });
    const cell = (type: string, ...content: JSONContent[]): JSONContent => ({ type, attrs: {}, content });
    const table = (header: JSONContent, body: JSONContent[]): JSONContent => ({ type: 'table', content: [{ type: 'tableRow', content: [cell('tableHeader', header)] }, { type: 'tableRow', content: [cell('tableCell', ...body)] }] });

    it('writes overlapping bold and italic as emphasis, never as HTML tags', () => {
        const written = manager.serialize(doc({ type: 'paragraph', content: [text('one ', 'bold'), text('two', 'bold', 'italic'), text(' three', 'italic')] }));
        expect(written).not.toMatch(/</);
        expect(manager.parse(written).content?.[0]?.content?.map((node) => node.text).join('')).toBe('one two three');
    });

    it('keeps a table cell on one line without HTML or blocks', () => {
        const written = manager.serialize(doc(table(
            { type: 'paragraph', content: [text('h')] },
            [{ type: 'paragraph', content: [text('a'), { type: 'hardBreak' }, text('b')] }, { type: 'heading', attrs: { level: 2 }, content: [text('c')] }],
        )));
        expect(written).not.toMatch(/<|##/);
        expect(written).toContain('a b c');
    });

    it('writes a rule inside a list item that cannot turn the item into a heading', () => {
        const item = { type: 'listItem', content: [{ type: 'paragraph', content: [text('a')] }, { type: 'horizontalRule' }, { type: 'paragraph', content: [text('b')] }] };
        expect(manager.serialize(doc({ type: 'bulletList', content: [item] }))).toBe('- a\n  ***\n\n  b');
    });

    it('drops the indentation that would turn a paragraph into a code block', () => {
        const written = manager.serialize(doc({ type: 'paragraph', content: [text('    a'), { type: 'hardBreak' }, text('\tb')] }));
        expect(written).toBe('a  \nb');
    });
});
