import { afterEach, expect, test, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { NetworkError } from '../domain/networkError.js';
import { useApi } from './useApi.js';

const api = useApi();

afterEach(() => vi.unstubAllGlobals());

function server() {
    const fetch = vi.fn(async (url, { method }) => (method === 'GET'
        ? new Response(JSON.stringify('old'))
        : new Response(JSON.stringify({ data: null, refreshed: { '/shared': 'new' } }), { headers: { 'X-Refreshed': '1' } })));
    vi.stubGlobal('fetch', fetch);
    return fetch;
}

const asked = (fetch) => JSON.parse(fetch.mock.lastCall[1].headers['X-Refresh'] ?? '[]');

test('an address is followed until its last follower stops, whatever ref they share', async () => {
    const fetch = server();
    const target = ref(null);
    const first = effectScope();
    const second = effectScope();
    await first.run(() => api.load('/shared', target));
    await second.run(() => api.load('/shared', target));
    await api.load('/shared', target);

    second.stop();
    await api.post('/save');
    expect(asked(fetch)).toEqual(['/shared']);
    expect(target.value).toBe('new');

    first.stop();
    await api.post('/save');
    expect(asked(fetch)).toEqual([]);
});

function heldServer() {
    const sent = [];
    vi.stubGlobal('fetch', vi.fn((url, { method }) => new Promise((resolve, reject) => {
        const json = (body) => resolve(new Response(JSON.stringify(body), { headers: { 'X-Refreshed': '1' } }));
        sent.push({
            method,
            answer: (body) => json(method === 'GET' ? body : { data: null, refreshed: body ?? {} }),
            refuse: () => resolve(new Response('{}', { status: 422 })),
            drop: () => reject(new TypeError('offline')),
        });
    })));
    return sent;
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

async function answer(request, body) {
    request.answer(body);
    await settle();
}

function loading(url, target = ref(null)) {
    const page = { target, done: false, error: null };
    effectScope().run(() => api.load(url, target)).then(() => { page.done = true; }, (error) => { page.error = error; });
    return page;
}

test('a page overtaken by a save asks again and is loaded only with that answer', async () => {
    const sent = heldServer();
    api.post('/save');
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
    api.post('/save');
    const page = loading('/seen', ref(null));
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
    api.post('/save');

    await answer(sent[1], { '/brought': 'saved' });
    await answer(sent[0], 'before');

    expect([page.target.value, page.done, sent.length]).toEqual(['saved', true, 2]);
});

test('the data is read after the last of several saves', async () => {
    const sent = heldServer();
    const page = loading('/several');
    api.post('/save');
    api.post('/save');

    await answer(sent[1], { '/several': 'first save' });
    await answer(sent[2]);
    await answer(sent[0], 'before');
    api.post('/save');
    await answer(sent[4]);
    await answer(sent[3], 'between');
    await answer(sent[5], 'last');

    expect([page.target.value, page.done, sent.length]).toEqual(['last', true, 6]);
});

test('a second request that fails fails the load, which can be tried again', async () => {
    const sent = heldServer();
    api.post('/save');
    const page = loading('/failing');
    await answer(sent[0]);
    await answer(sent[1], 'before');
    sent[2].drop();
    await settle();
    expect([page.target.value, page.error]).toEqual([null, expect.any(NetworkError)]);

    const retry = loading('/failing');
    await answer(sent[3], 'after');
    expect(retry.target.value).toBe('after');
});

test.each(['refuse', 'drop'])('a save that ends in %s leaves the first answer in place', async (end) => {
    const sent = heldServer();
    api.post('/save').catch(() => {});
    const page = loading(`/unsaved-${end}`);

    sent[0][end]();
    await answer(sent[1], 'first');

    expect([page.target.value, sent.length]).toEqual(['first', 2]);
});

test('an order being saved is not replaced, and the repeated request still ends', async () => {
    const sent = heldServer();
    const target = ref(null);
    let saving = false;
    api.hold('/ordered', () => saving);
    loading('/ordered', target);
    await answer(sent[0], 'old');
    const page = loading('/ordered', target);
    saving = true;
    api.post('/save');

    await answer(sent[2]);
    await answer(sent[1], 'before');
    await answer(sent[3], 'after');

    expect([page.target.value, sent.length]).toEqual(['old', 4]);
});
