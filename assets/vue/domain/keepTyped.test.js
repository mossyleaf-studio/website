import { describe, expect, it } from 'vitest';
import { keepTyped } from './keepTyped.js';

describe('keepTyped', () => {
    it('takes the stored text only where the form still holds what was sent, language by language', () => {
        const sent = { slug: 'sent ', title: { en: 'sent ', fr: 'envoyé ' } };
        const stored = { slug: 'sent', title: { en: 'sent', fr: 'envoyé' } };

        expect(keepTyped({ slug: 'old', title: { en: 'sent and more', fr: 'envoyé ' } }, sent, stored))
            .toEqual({ slug: 'old', title: { en: 'sent and more', fr: 'envoyé' } });
        expect(keepTyped(sent, sent, stored)).toEqual(stored);
    });
});
