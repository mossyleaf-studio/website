import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const STATIC = /(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g;
const DYNAMIC = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;
const EDITOR = /@tiptap|markdownEditor|RichTextField/;

function load(file) {
    const source = readFileSync(file, 'utf8');
    return /\.vue$/.test(file) ? source.replace(/<style[\s\S]*?<\/style>/g, '') : source;
}

function reach(entry, { lazy }) {
    const seen = new Set();
    const specifiers = new Set();
    const visit = (file) => {
        if (seen.has(file)) return;
        seen.add(file);
        const source = load(file);
        const found = [...source.matchAll(STATIC)].map((match) => match[1] ?? match[2]);
        if (lazy) found.push(...[...source.matchAll(DYNAMIC)].map((match) => match[1]));
        found.forEach((specifier) => {
            specifiers.add(specifier);
            if (!specifier.startsWith('.')) return;
            const target = resolve(dirname(file), specifier);
            if (existsSync(target)) visit(target);
        });
    };
    visit(resolve(entry));
    return [...seen, ...specifiers];
}

describe('the rich text editor', () => {
    it.each(['assets/site.js', 'assets/shop.js'])('is nowhere in what %s loads, lazy imports included', (entry) => {
        expect(reach(entry, { lazy: true }).filter((item) => EDITOR.test(item))).toEqual([]);
    });

    it('is only reached from the admin through a lazy import', () => {
        expect(reach('assets/admin.js', { lazy: false }).filter((item) => EDITOR.test(item))).toEqual([]);
        expect(reach('assets/admin.js', { lazy: true }).some((item) => /RichTextField/.test(item))).toBe(true);
    });
});

describe('the admin client', () => {
    const ADMIN_ONLY = [/infrastructure\/useApi\.js$/, /infrastructure\/responseCache\.js$/, /vue\/i18n\/index\.js$/];

    it.each(['assets/site.js', 'assets/shop.js'])('is nowhere in what %s loads, nor are the admin texts', (entry) => {
        const loaded = reach(entry, { lazy: true });
        expect(ADMIN_ONLY.flatMap((pattern) => loaded.filter((item) => pattern.test(item)))).toEqual([]);
    });

    it('is found from the admin, so the check above looks for files that exist', () => {
        const loaded = reach('assets/admin.js', { lazy: true });
        ADMIN_ONLY.forEach((pattern) => expect(loaded.some((item) => pattern.test(item))).toBe(true));
    });
});
