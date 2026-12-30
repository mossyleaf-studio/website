import { ref } from 'vue';
import { ApiError } from '../domain/apiError.js';

export const sessionExpired = ref(0);

export async function send(url, options) {
    const response = await fetch(url, options);

    if (response.status === 401) sessionExpired.value += 1;

    const payload = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
        throw new ApiError(payload?.detail ?? payload?.title ?? '', response.status, payload?.violations ?? [], payload?.code ?? null);
    }

    return { payload, headers: response.headers };
}

export const postJson = async (url, body) =>
    (await send(url, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).payload;

export const getJson = async (url) => (await send(url, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })).payload;
