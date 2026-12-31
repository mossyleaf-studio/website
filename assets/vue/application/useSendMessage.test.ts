import { afterEach, describe, expect, it, vi } from 'vitest';
import { useSendMessage } from './useSendMessage.ts';

const MESSAGE = { name: 'Ada', email: 'ada@example.com', message: 'Hello', website: '' };

const answering = (status: number, body = {}) => {
    const fetch = vi.fn((_url: string, _init: { method: string; body: string }) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) }));
    vi.stubGlobal('fetch', fetch);

    return fetch;
};

afterEach(() => vi.unstubAllGlobals());

describe('sending a message', () => {
    it('posts it once, even when asked again while it is being sent', async () => {
        const fetch = answering(201);
        const { sending, send } = useSendMessage('/contact');

        const first = send(MESSAGE);
        expect(sending.value).toBe(true);
        expect(await send(MESSAGE)).toBeNull();
        expect(await first).toEqual({ outcome: 'sent' });
        expect(sending.value).toBe(false);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(fetch.mock.calls[0]?.[0]).toBe('/contact');
        expect(fetch.mock.calls[0]?.[1].method).toBe('POST');
        expect(JSON.parse(fetch.mock.calls[0]?.[1].body ?? '')).toEqual(MESSAGE);
    });

    it('gives back the fields the server refuses', async () => {
        answering(422, { violations: [{ propertyPath: 'email', title: 'no' }] });

        expect(await useSendMessage('/contact').send(MESSAGE)).toEqual({ outcome: 'fields', fields: { email: { text: 'no' } } });
    });

    it.each([
        [429, 'tooMany'],
        [404, 'closed'],
        [500, 'other'],
        [422, 'other'],
    ])('tells a %s apart as %s, and can be sent again', async (status, failure) => {
        answering(status, { violations: [{ propertyPath: 'unknown', title: 'no' }] });
        const { sending, send } = useSendMessage('/contact');

        expect(await send(MESSAGE)).toEqual({ outcome: 'failure', failure });
        expect(sending.value).toBe(false);
    });

    it('says other when offline', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));

        expect(await useSendMessage('/contact').send(MESSAGE)).toEqual({ outcome: 'failure', failure: 'other' });
    });
});
