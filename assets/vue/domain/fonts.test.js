import { expect, it } from 'vitest';
import { googleStylesheet } from './fonts.js';

it('builds the Google stylesheet address of a family', () => {
    expect(googleStylesheet('Playfair Display & Co')).toBe('https://fonts.googleapis.com/css2?family=Playfair+Display+%26+Co:wght@300;400;700&display=swap');
});
