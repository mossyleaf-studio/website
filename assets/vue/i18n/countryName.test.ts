import { describe, expect, it } from 'vitest';
import { countryName } from './countryName.ts';

describe('countryName', () => {
    it('names a country in the given language', () => {
        expect(countryName('FR', 'en-GB')).toBe('France');
        expect(countryName('DE', 'fr-FR')).toBe('Allemagne');
    });

    it('falls back on the code', () => {
        expect(countryName('??', 'en-GB')).toBe('??');
    });
});
