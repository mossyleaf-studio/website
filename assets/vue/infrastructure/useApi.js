import { send } from './http.js';
import { apply, followed, fresh, hold, load, publish } from './responseCache.js';

const REFRESH_HEADER = 'X-Refresh';
const REFRESHED_HEADER = 'X-Refreshed';

async function request(method, url, body, refresh = []) {
    const json = body !== undefined && !(body instanceof FormData);
    const { payload, headers } = await send(url, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            ...(json ? { 'Content-Type': 'application/json' } : {}),
            ...(refresh.length > 0 ? { [REFRESH_HEADER]: JSON.stringify(refresh) } : {}),
        },
        body: json ? JSON.stringify(body) : body,
    });

    if (method === 'GET') return payload;

    return headers.has(REFRESHED_HEADER) ? payload : { data: payload, refreshed: {} };
}

const get = (url) => request('GET', url);

async function change(method, url, body) {
    const { data, refreshed = {} } = await request(method, url, body, followed());
    apply(refreshed);
    return data;
}

async function refreshAll() {
    await Promise.allSettled(followed().map((url) => fresh(url, get)));
}

export function useApi() {
    return {
        load: (url, target) => load(url, target, get),
        refresh: (url) => fresh(url, get),
        refreshAll,
        publish,
        hold,
        get,
        post: (url, body = {}) => change('POST', url, body),
        put: (url, body = {}) => change('PUT', url, body),
        patch: (url, body = {}) => change('PATCH', url, body),
        del: (url) => change('DELETE', url),
    };
}
