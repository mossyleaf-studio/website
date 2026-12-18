import { describe, expect, it } from 'vitest';
import { isSafeLink, markdownManager } from './markdownEditor.js';

const manager = markdownManager();
const round = (text) => manager.serialize(manager.parse(text));

const CASES = {
    'headings, a line break and a list': ['## Who we are\nA small studio.\nIt draws ferns.\n\n- One\n- Two', '## Who we are\n\nA small studio.  \nIt draws ferns.\n\n- One\n- Two'],
    'every heading level': ['# One\n## Two\n### Three\n###### Six', '# One\n\n## Two\n\n### Three\n\n###### Six'],
    'emphasis, strikethrough and code': ['*a* **b** ~~c~~ `d`', '*a* **b** ~~c~~ `d`'],
    'raw HTML stays text': ['<script>alert(1)</script>\n\nA <b>bold</b> word\n\n<div>\n*x*\n</div>', '&lt;script&gt;alert(1)&lt;/script&gt;\n\nA &lt;b&gt;bold&lt;/b&gt; word\n\n&lt;div&gt;  \n\\*x\\*  \n&lt;/div&gt;'],
    'links': ['[a](https://example.com/) [b](mailto:hi@example.com)', '[a](https://example.com/) [b](mailto:hi@example.com)'],
    'an ordered list that starts at three and nests': ['3. Three\n   - nested\n4. Four', '3. Three\n   - nested\n4. Four'],
    'a quote, a code block and a rule': ['> Quoted\n\n```\ncode <b> # x\n```\n\n---', '> Quoted\n\n```\ncode <b> # x\n```\n\n---'],
    'a table': ['| A | B |\n| :-: | --- |\n| 1 | 2 |', '| A   | B   |\n| :---: | --- |\n| 1   | 2   |'],
    'literal marks and angle brackets': ['\\* star \\_ under \\# hash \\< lt \\> gt 2 * 3 * 4', '\\* star \\_ under # hash &lt; lt &gt; gt 2 \\* 3 \\* 4'],
    'line starts that would turn into blocks': ['\\# a\n\n\\- b\n\n1\\. c\n\nd\n\\=== e', '\\# a\n\n\\- b\n\n1\\. c\n\nd  \n\\=== e'],
    'blank lines are not kept': ['a\n\n\n\nb', 'a\n\nb'],
    'nothing': ['', ''],
};

describe('the Markdown the editor writes', () => {
    it.each(Object.entries(CASES))('%s', (_name, [input, expected]) => {
        expect(round(input)).toBe(expected);
    });

    it.each(Object.entries(CASES))('%s reads back as the same document', (_name, [input]) => {
        expect(manager.parse(round(input))).toEqual(manager.parse(input));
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
    const paragraph = (text) => ({ type: 'paragraph', ...(text ? { content: [{ type: 'text', text }] } : {}) });
    const item = (text) => ({ type: 'listItem', content: [paragraph(text)] });

    it('writes an empty list item and an empty table cell without failing', () => {
        const list = { type: 'bulletList', content: [item('one'), item('')] };
        const cell = { type: 'tableCell', attrs: {}, content: [paragraph('')] };
        const table = { type: 'table', content: [{ type: 'tableRow', content: [{ ...cell, type: 'tableHeader' }] }, { type: 'tableRow', content: [cell] }] };

        expect(() => manager.serialize({ type: 'doc', content: [list, table] })).not.toThrow();
        expect(manager.serialize({ type: 'doc', content: [paragraph('a'), paragraph(''), paragraph('b')] })).toBe('a\n\nb');
    });
});
