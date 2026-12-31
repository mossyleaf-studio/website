import { describe, expect, it } from 'vitest';

const files = import.meta.glob<Messages>('./*/*.json', { eager: true, import: 'default' });

type Messages = { [key: string]: string | Messages };

const flatten = (messages: Messages, prefix = ''): [string, string][] =>
    Object.entries(messages).flatMap(([key, value]) => (typeof value === 'string' ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`)));

const placeholders = (messages: Messages) => Object.fromEntries(flatten(messages).map(([key, text]) => [key, [...new Set(text.match(/\{[^}]*\}/g))].sort()]));

const read = (path: string): Messages => files[path] ?? expect.fail(`No file ${path}.`);

const namespaces = [...new Set(Object.keys(files).map((path) => path.split('/')[2] ?? ''))];

describe('translations', () => {
    it('finds the namespaces of both languages', () => {
        expect(namespaces).toContain('site.json');
        expect(Object.keys(files).sort()).toEqual(['en', 'fr'].flatMap((language) => namespaces.map((namespace) => `./${language}/${namespace}`)).sort());
    });

    it.each(namespaces)('%s has the same keys and placeholders in English and French', (namespace) => {
        expect(placeholders(read(`./fr/${namespace}`))).toEqual(placeholders(read(`./en/${namespace}`)));
    });
});

describe('shop labels', () => {
    const messages = ['en', 'fr'].flatMap((language) => flatten(read(`./${language}/site.json`)).map(([key, text]): [string, string] => [`${language}.${key}`, text]));

    it.each(messages)('%s only uses the syntax Twig reads too', (key, text) => {
        expect(text).not.toMatch(/[@$<>]/);
        expect(text.replace(/\{\w+\}/g, '')).not.toMatch(/[{}]/);
        expect(text.split('|').length).toBeLessThanOrEqual(2);
    });

    it.each(messages.filter(([, text]) => text.includes('|')))('%s counts with a {count} placeholder', (key, text) => {
        expect(text).toContain('{count}');
    });
});
