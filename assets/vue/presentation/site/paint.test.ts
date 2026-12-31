import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const files = (directory: URL): URL[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, directory);

        return entry.isDirectory() ? files(path) : [path];
    });

const painted = [new URL('./', import.meta.url), new URL('../../../styles/site/', import.meta.url)]
    .flatMap(files)
    .filter((file) => /\.(css|vue)$/.test(file.pathname));

const offenders = (pattern: RegExp) =>
    painted.filter((file) => pattern.test(readFileSync(file, 'utf8'))).map((file) => fileURLToPath(file).replace(/^.*\/assets\//, 'assets/'));

test('the paint checks read the components of the public site', () => {
    expect(painted.filter((file) => file.pathname.endsWith('.vue'))).not.toEqual([]);
});

test('the public site paints without blend modes, which Firefox scrolls slowly on old machines', () => {
    expect(offenders(/(background|mix)-blend-mode/)).toEqual([]);
});

test('the public site styles do without :has(), which Firefox before 121 does not know', () => {
    expect(offenders(/:has\(/)).toEqual([]);
});
