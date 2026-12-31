import { ref } from 'vue';
import { ApiError, type Violation } from '../domain/apiError.ts';
import { NetworkError } from '../domain/networkError.ts';

export const sessionExpired = ref(0);

interface Problem { detail?: string; title?: string; violations?: Violation[]; code?: string }

const unanswered = (cause: unknown) => new NetworkError(cause instanceof Error ? cause.message : String(cause), { cause });

export async function send(url: string, options: RequestInit) {
    const response = await fetch(url, options).catch((error: unknown) => { throw unanswered(error); });

    if (response.status === 401) sessionExpired.value += 1;

    const payload: unknown = response.status === 204 ? null : await response.json().catch((error: unknown) => {
        if (response.ok && error instanceof TypeError) throw unanswered(error);
        return null;
    });

    if (!response.ok) {
        const problem = (payload ?? {}) as Problem;
        throw new ApiError(problem.detail ?? problem.title ?? '', response.status, problem.violations ?? [], problem.code ?? null);
    }

    return { payload, headers: response.headers };
}

export const postJson = async (url: string, body: unknown) =>
    (await send(url, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).payload;

export const getJson = async (url: string) => (await send(url, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } })).payload;
