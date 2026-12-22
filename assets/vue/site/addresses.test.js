import { describe, expect, it } from 'vitest';
import { addressAdvice, addressQuery, looksUp } from './addresses.js';

const port = { line1: '8 Boulevard du Port', postalCode: '95000', city: 'Cergy' };

describe('looksUp', () => {
    it('only searches French addresses', () => {
        expect(['FR', 'MC', 'DE', null].map(looksUp)).toEqual([true, false, false, false]);
    });
});

describe('addressQuery', () => {
    it('waits for three characters of the street', () => {
        expect(addressQuery({ line1: ' 8 ', postalCode: '95000', city: 'Cergy' })).toBeNull();
    });

    it('adds the postal code and the city once they are written', () => {
        expect(addressQuery({ line1: ' 8 boulevard ', postalCode: '', city: '' })).toBe('8 boulevard');
        expect(addressQuery({ line1: '8 boulevard', postalCode: '95 000', city: ' Cergy ' })).toBe('8 boulevard 95000 Cergy');
    });

    it('stays within what the server accepts', () => {
        expect(addressQuery({ line1: 'a'.repeat(250), postalCode: '', city: '' })).toHaveLength(200);
    });
});

describe('addressAdvice', () => {
    it('says nothing when the address is known, whatever its case, accents and punctuation', () => {
        expect(addressAdvice({ line1: '8, boulevard du port', postalCode: '95 000', city: 'CERGY' }, [port])).toBeNull();
        expect(addressAdvice({ line1: '5bis rue de l’Eglise', postalCode: '95000', city: 'Cergy' }, [port, { line1: '5 bis Rue de l\'Église', postalCode: '95000', city: 'Cergy' }])).toBeNull();
    });

    it('offers the closest address when what is written differs', () => {
        expect(addressAdvice({ line1: '8 boulevard du pot', postalCode: '95000', city: 'Cergy' }, [port])).toEqual({ suggestion: port });
    });

    it('says when no address is close', () => {
        expect(addressAdvice({ line1: '1 rue nulle part', postalCode: '95000', city: 'Cergy' }, [])).toEqual({ suggestion: null });
    });
});
