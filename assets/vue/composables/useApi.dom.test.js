import { afterEach, expect, test, vi } from 'vitest';
import { effectScope, ref } from 'vue';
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
