import { describe, expect, it } from 'vitest';
import { elementOf } from './markdown.js';

describe('elementOf', () => {
    it('keeps the heading level the server chose', () => {
        expect(elementOf({ type: 'heading', level: 3 }).tag).toBe('h3');
    });

    it('maps a list to ol or ul with its start', () => {
        expect(elementOf({ type: 'list', ordered: true, start: 3 })).toEqual({ tag: 'ol', attrs: { start: 3 } });
        expect(elementOf({ type: 'list', ordered: false }).tag).toBe('ul');
    });

    it('maps a header cell to th with a column scope and its alignment', () => {
        expect(elementOf({ type: 'cell', header: true, align: 'center' })).toEqual({ tag: 'th', attrs: { scope: 'col', 'data-align': 'center' } });
        expect(elementOf({ type: 'cell', header: false }).tag).toBe('td');
    });

    it('carries the link target', () => {
        expect(elementOf({ type: 'link', href: 'https://example.com/' })).toEqual({ tag: 'a', attrs: { href: 'https://example.com/' } });
    });

    it('maps the plain containers', () => {
        expect(['paragraph', 'blockquote', 'em', 'strong', 'del', 'item', 'row'].map((type) => elementOf({ type }).tag)).toEqual(['p', 'blockquote', 'em', 'strong', 'del', 'li', 'tr']);
    });
});
