import { afterEach, expect, test, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { NetworkError } from '../domain/networkError.ts';
import { useApi } from './useApi.ts';

const api = useApi();

afterEach(() => vi.unstubAllGlobals());

interface Held { method: string; answer: (body: unknown) => void; refuse: () => void; drop: () => void }

function heldServer() {
    const sent: Held[] = [];
    vi.stubGlobal('fetch', vi.fn((_url: string, { method }: { method: string }) => new Promise((resolve, reject) => {
        const json = (body: unknown) => { resolve(new Response(JSON.stringify(body), { headers: { 'X-Refreshed': '1' } })); };
        sent.push({
            method,
            answer: (body: unknown) => { json(method === 'GET' ? body : { data: null, refreshed: body ?? {} }); },
            refuse: () => { resolve(new Response('{}', { status: 422 })); },
            drop: () => { reject(new TypeError('offline')); },
        });
    })));
    return sent;
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

async function answer(request: Held | undefined, body?: unknown) {
    request?.answer(body);
    await settle();
}

function loading(url: string, target = ref<unknown>(null)) {
    const page: { target: typeof target; done: boolean; error: unknown } = { target, done: false, error: null };
    effectScope(true).run(() => api.load(url, target))?.then(() => { page.done = true; }, (error: unknown) => { page.error = error; });
    return page;
}

test('a page overtaken by a save asks again and is loaded only with that answer', async () => {
    const sent = heldServer();
    void api.post('/save');
    const page = loading('/first');
    const twin = loading('/first');

    await answer(sent[0]);
    await answer(sent[1], 'before');
    expect([page.target.value, page.done, sent.length]).toEqual([null, false, 3]);

    await answer(sent[2], 'after');
    expect([page.target.value, page.done, twin.target.value, sent.length]).toEqual(['after', true, 'after', 3]);
});

test('a page seen before shows its old data until the answer read after the save', async () => {
    const sent = heldServer();
    loading('/seen');
    await answer(sent[0], 'old');
    void api.post('/save');
    const page = loading('/seen', ref<unknown>(null));
    expect(page.target.value).toBe('old');

    await answer(sent[1]);
    await answer(sent[2], 'before');
    expect(page.target.value).toBe('old');

    await answer(sent[3], 'after');
    expect(page.target.value).toBe('after');
});

test('a save that brings the address is not replaced, nor asked for again', async () => {
    const sent = heldServer();
    const page = loading('/brought');
    void api.post('/save');

    await answer(sent[1], { '/brought': 'saved' });
    await answer(sent[0], 'before');

    expect([page.target.value, page.done, sent.length]).toEqual(['saved', true, 2]);
});

test('the data is read after the last of several saves', async () => {
    const sent = heldServer();
    const page = loading('/several');
    void api.post('/save');
    void api.post('/save');

    await answer(sent[1], { '/several': 'first save' });
    await answer(sent[2]);
    await answer(sent[0], 'before');
    void api.post('/save');
    await answer(sent[4]);
    await answer(sent[3], 'between');
    await answer(sent[5], 'last');

    expect([page.target.value, page.done, sent.length]).toEqual(['last', true, 6]);
});

test('a second request that fails fails the load, which can be tried again', async () => {
    const sent = heldServer();
    void api.post('/save');
    const page = loading('/failing');
    await answer(sent[0]);
    await answer(sent[1], 'before');
    sent[2]?.drop();
    await settle();
    expect([page.target.value, page.error]).toEqual([null, expect.any(NetworkError)]);

    const retry = loading('/failing');
    await answer(sent[3], 'after');
    expect(retry.target.value).toBe('after');
});

test.each(['refuse', 'drop'] as const)('a save that ends in %s leaves the first answer in place', async (end) => {
    const sent = heldServer();
    api.post('/save').catch(() => {});
    const page = loading(`/unsaved-${end}`);

    sent[0]?.[end]();
    await answer(sent[1], 'first');

    expect([page.target.value, sent.length]).toEqual(['first', 2]);
});

test('an order being saved is not replaced, and the repeated request still ends', async () => {
    const sent = heldServer();
    const target = ref<unknown>(null);
    let saving = false;
    api.hold('/ordered', () => saving);
    loading('/ordered', target);
    await answer(sent[0], 'old');
    const page = loading('/ordered', target);
    saving = true;
    void api.post('/save');

    await answer(sent[2]);
    await answer(sent[1], 'before');
    await answer(sent[3], 'after');

    expect([page.target.value, sent.length]).toEqual(['old', 4]);
});
