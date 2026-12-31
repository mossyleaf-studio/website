import { describe, expect, it } from 'vitest';
import { boundedQuantity, partOptions, preselectedVariant, variantAfterChoosing } from './buying.ts';

const variant = (sku: string, available: number) => ({ sku, name: sku, available, soldOut: available === 0 });

describe('preselectedVariant', () => {
    it('picks the first variant that can be bought', () => {
        expect(preselectedVariant([variant('A3', 0), variant('A4', 2), variant('A5', 7)])?.sku).toBe('A4');
    });

    it('picks none when every one is sold out', () => {
        expect(preselectedVariant([variant('A3', 0), variant('A4', 0)])).toBeNull();
    });

    it('has nothing to pick without variants', () => {
        expect(preselectedVariant([])).toBeNull();
    });
});

describe('boundedQuantity', () => {
    it.each([
        [3, 5, 3],
        [0, 5, 1],
        [-2, 5, 1],
        [9, 5, 5],
        [2.6, 5, 2],
        [Number.NaN, 5, 1],
        [4, 0, 1],
    ])('keeps %s within 1 and %i as %i', (value, available, quantity) => {
        expect(boundedQuantity(value, available)).toBe(quantity);
    });
});

const combination = (format: string, option: string | null, available: number) => ({ sku: `${format}-${option}`, format, option, available, soldOut: available === 0 });

const sizes = [combination('15x15', 'green', 3), combination('15x15', 'red', 0), combination('8x8', 'blue', 0), combination('8x8', 'green', 2)];

describe('variantAfterChoosing', () => {
    it.each([
        ['keeps the other part when the combination exists', '8x8-green', 'format', '15x15', '15x15-green'],
        ['keeps the other part even when the combination is sold out', '15x15-green', 'option', 'red', '15x15-red'],
        ['takes the first available one when the combination is missing', '15x15-red', 'format', '8x8', '8x8-green'],
        ['takes a sold out one when nothing with the value is available', '8x8-green', 'option', 'red', '15x15-red'],
    ])('%s', (_rule, from, part, value, sku) => {
        const current = sizes.find((entry) => entry.sku === from);

        expect(variantAfterChoosing(sizes, current, part as 'format' | 'option', value)?.sku).toBe(sku);
    });
});

describe('partOptions', () => {
    it('lists the values in catalogue order and tells a missing combination from a sold out one', () => {
        const marks = (current: (typeof sizes)[number] | null, part: 'format' | 'option') => partOptions(sizes, current, part).map(({ value, mark }) => [value, mark]);

        expect(marks(sizes[0] ?? null, 'option')).toEqual([['green', null], ['red', 'soldOut'], ['blue', 'missing']]);
        expect(marks(sizes[1] ?? null, 'format')).toEqual([['15x15', 'soldOut'], ['8x8', 'missing']]);
    });

    it('marks every value sold out when nothing can be chosen', () => {
        const gone = [combination('15x15', 'green', 0), combination('8x8', 'red', 0)];

        expect(partOptions(gone, null, 'format').map(({ mark }) => mark)).toEqual(['soldOut', 'soldOut']);
    });
});
