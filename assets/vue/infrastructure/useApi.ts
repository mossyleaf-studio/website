import type { Ref } from 'vue';
import { send } from './http.ts';
import { apply, followed, fresh, hold, load, publish } from './responseCache.ts';

const REFRESH_HEADER = 'X-Refresh';
const REFRESHED_HEADER = 'X-Refreshed';

interface Envelope { data: unknown; refreshed?: Record<string, unknown> }

async function request(method: string, url: string, body?: unknown, refresh: string[] = []) {
    const json = body !== undefined && !(body instanceof FormData);
    const { payload, headers } = await send(url, {
        method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            ...(json ? { 'Content-Type': 'application/json' } : {}),
            ...(refresh.length > 0 ? { [REFRESH_HEADER]: JSON.stringify(refresh) } : {}),
        },
        body: json ? JSON.stringify(body) : body ?? null,
    });

    if (method === 'GET') return payload;

    return headers.has(REFRESHED_HEADER) ? payload : { data: payload, refreshed: {} };
}

const get = (url: string) => request('GET', url);

async function change<T>(method: string, url: string, body?: unknown): Promise<T> {
    const { data, refreshed = {} } = await request(method, url, body, followed()) as Envelope;
    apply(refreshed);
    return data as T;
}

async function refreshAll() {
    await Promise.allSettled(followed().map((url) => fresh(url, get)));
}

export function useApi() {
    return {
        load: <T>(url: string, target: Ref<T>) => load(url, target, get),
        refresh: (url: string) => fresh(url, get),
        refreshAll,
        publish,
        hold,
        get: async <T = unknown>(url: string) => await get(url) as T,
        post: <T = unknown>(url: string, body: unknown = {}) => change<T>('POST', url, body),
        put: <T = unknown>(url: string, body: unknown = {}) => change<T>('PUT', url, body),
        patch: <T = unknown>(url: string, body: unknown = {}) => change<T>('PATCH', url, body),
        del: <T = unknown>(url: string) => change<T>('DELETE', url),
    };
}
