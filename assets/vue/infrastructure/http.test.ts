import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../domain/apiError.ts';
import { NetworkError } from '../domain/networkError.ts';
import { getJson, postJson } from './http.ts';

const answer = (status: number, body: unknown = null, type = 'application/problem+json') =>
    new Response(body === null ? null : JSON.stringify(body), { status, headers: body === null ? {} : { 'Content-Type': type } });

function fakeFetch(response: unknown) {
    const fetch = vi.fn(() => Promise.resolve(response));
    vi.stubGlobal('fetch', fetch);
    return fetch;
}

afterEach(() => vi.unstubAllGlobals());

describe('postJson', () => {
    it('posts the body as JSON with the cookies of the site', async () => {
        const fetch = fakeFetch(answer(204));

        await postJson('/beta/api/shop/fr/contact', { name: 'Lou' });

        expect(fetch).toHaveBeenCalledWith('/beta/api/shop/fr/contact', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: '{"name":"Lou"}',
        });
    });

    it('answers null when there is no content', async () => {
        fakeFetch(answer(204));

        await expect(postJson('/api/shop/en/contact', {})).resolves.toBeNull();
    });

    it('answers the JSON the server sends back', async () => {
        fakeFetch(answer(200, { total: 1500 }, 'application/json'));

        await expect(postJson('/api/shop/en/quote', {})).resolves.toEqual({ total: 1500 });
    });

    it('throws the status, the code and the detail of a problem', async () => {
        fakeFetch(answer(429, { title: 'Too many requests', status: 429, detail: 'Try again later.', code: 'problem.too_many_requests' }));

        const error = await postJson('/api/shop/en/contact', {}).catch((caught: unknown) => caught);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 429, code: 'problem.too_many_requests', message: 'Try again later.', violations: [] });
    });

    it('throws the violations of a refused payload', async () => {
        const violations = [{ propertyPath: 'email', title: 'Enter your email address.' }];
        fakeFetch(answer(422, { title: 'Validation Failed', detail: 'email: Enter your email address.', violations }, 'application/json'));

        const error = await postJson('/api/shop/en/contact', {}).catch((caught: unknown) => caught);

        expect(error).toMatchObject({ status: 422, code: null, violations });
        expect((error as ApiError).fieldErrors).toEqual({ email: 'Enter your email address.' });
    });

    it('throws the status alone when the answer is not JSON', async () => {
        fakeFetch(new Response('<h1>Bad gateway</h1>', { status: 502, headers: { 'Content-Type': 'text/html' } }));

        const error = await postJson('/api/shop/en/contact', {}).catch((caught: unknown) => caught);

        expect(error).toMatchObject({ status: 502, code: null, violations: [], message: '' });
    });

    it('tells a request with no answer apart from a programming error', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));

        await expect(postJson('/api/shop/en/contact', {})).rejects.toBeInstanceOf(NetworkError);
    });

    it('reads a connection lost during a successful answer as no answer', async () => {
        fakeFetch({ ok: true, status: 200, headers: new Headers(), json: () => Promise.reject(new TypeError('network error')) });

        await expect(postJson('/api/shop/en/quote', {})).rejects.toBeInstanceOf(NetworkError);
    });
});

describe('getJson', () => {
    it('asks for JSON with the cookies of the site, never from the cache', async () => {
        const fetch = fakeFetch(answer(200, { status: 'paid' }, 'application/json'));

        await expect(getJson('/beta/api/shop/fr/orders/token')).resolves.toEqual({ status: 'paid' });
        expect(fetch).toHaveBeenCalledWith('/beta/api/shop/fr/orders/token', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    });

    it('throws the status and the code of a problem', async () => {
        fakeFetch(answer(404, { title: 'Not found', status: 404, code: 'problem.not_found' }));

        await expect(getJson('/api/shop/fr/orders/token')).rejects.toMatchObject({ status: 404, code: 'problem.not_found' });
    });
});
