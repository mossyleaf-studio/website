import { ref } from 'vue';
import { ApiError } from '../domain/apiError.js';
import { NetworkError } from '../domain/networkError.js';

export const sessionExpired = ref(0);

const unanswered = (cause) => new NetworkError(cause.message, { cause });

export async function send(url, options) {
    const response = await fetch(url, options).catch((error) => { throw unanswered(error); });

    if (response.status === 401) sessionExpired.value += 1;

    const payload = response.status === 204 ? null : await response.json().catch((error) => {
        if (response.ok && error instanceof TypeError) throw unanswered(error);
        return null;
    });

    if (!response.ok) {
        throw new ApiError(payload?.detail ?? payload?.title ?? '', response.status, payload?.violations ?? [], payload?.code ?? null);
    }

    return { payload, headers: response.headers };
}

export const postJson = async (url, body) =>
    (await send(url, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).payload;

export const getJson = async (url) => (await send(url, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })).payload;
