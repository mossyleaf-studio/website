import { afterEach, expect, test, vi } from 'vitest';
import { ApiError } from '../domain/apiError.ts';
import { i18n } from '../i18n/index.ts';
import { postJson } from '../infrastructure/http.ts';
import { describeError } from './describeError.ts';
import { redirectWhenSessionExpires } from './signInRedirect.ts';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    i18n.global.locale.value = 'en';
});

test.each(['en', 'fr'])('an answer without a text reads as the common error in %s, any other text is kept', (language) => {
    i18n.global.locale.value = language;

    expect(describeError(new ApiError('', 502))).toBe(i18n.global.t('common.error'));
    expect(describeError(new ApiError('Try again later.', 429))).toBe('Try again later.');
    expect(describeError(new TypeError('Failed to fetch'))).toBe('Failed to fetch');
});

test.each([
    ['en', 'The server could not be reached. Check your connection and try again.'],
    ['fr', 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.'],
])('a request with no answer reads as a translated sentence in %s', async (language, sentence) => {
    i18n.global.locale.value = language;
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

    expect(describeError(await postJson('/api/admin/x', {}).catch((caught: unknown) => caught))).toBe(sentence);
});

test('a 401 goes to the sign-in page each time and still fails for its caller, once the admin asked for it', async () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))));

    await expect(postJson('/api/shop/en/quote', {})).rejects.toMatchObject({ status: 401 });
    expect(assign).not.toHaveBeenCalled();

    redirectWhenSessionExpires();
    await expect(postJson('/api/admin/x', {})).rejects.toMatchObject({ status: 401 });
    await expect(postJson('/api/admin/x', {})).rejects.toMatchObject({ status: 401 });
    expect(assign.mock.calls).toEqual([['/login'], ['/login']]);
});
