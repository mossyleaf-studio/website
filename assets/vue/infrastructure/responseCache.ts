import { getCurrentScope, onScopeDispose, type Ref } from 'vue';
import { ApiError } from '../domain/apiError.ts';

export type Get = (url: string) => Promise<unknown>;
interface Follower { show: (data: unknown) => void }

const cache = new Map<string, unknown>();
const targets = new Map<string, Set<Follower>>();
const holds = new Map<string, () => boolean>();
const guards = new Map<string, (data: unknown) => boolean>();
const fetching = new Map<string, Promise<unknown>>();
const published = new Map<string, number>();
let generation = 0;
let preloaded: Map<string, unknown> | null = null;

export const guard = (url: string, accepted: (data: unknown) => boolean) => guards.set(url, accepted);

const accepts = (url: string, data: unknown) => guards.get(url)?.(data) ?? true;

function takePreloaded(url: string) {
    if (preloaded === null) {
        const element = document.getElementById('app-preload');
        preloaded = new Map(element ? Object.entries(JSON.parse(element.textContent) as object) : []);
        element?.remove();
    }
    if (!preloaded.has(url)) return { found: false };
    const data = preloaded.get(url);
    preloaded.delete(url);
    return { found: accepts(url, data), data };
}

export function publish(url: string, data: unknown) {
    if (holds.get(url)?.() || !accepts(url, data)) return;
    published.set(url, generation);
    cache.set(url, data);
    targets.get(url)?.forEach(({ show }) => { show(data); });
}

export const hold = (url: string, held: () => boolean) => holds.set(url, held);

export const followed = () => [...targets.keys()];

function follow(url: string, follower: Follower) {
    if (!getCurrentScope()) return;
    const followers = targets.get(url) ?? new Set<Follower>();
    targets.set(url, followers.add(follower));
    onScopeDispose(() => {
        followers.delete(follower);
        if (followers.size === 0) targets.delete(url);
    });
}

async function latest(url: string, get: Get): Promise<unknown> {
    const startedAt = generation;
    const data = await get(url);
    if (!accepts(url, data)) throw new ApiError('', 200);
    if (startedAt === generation) publish(url, data);
    else if (published.get(url) !== generation) return latest(url, get);
    return cache.get(url) ?? data;
}

export function fresh(url: string, get: Get): Promise<unknown> {
    const running = fetching.get(url) ?? latest(url, get).finally(() => fetching.delete(url));
    fetching.set(url, running);
    return running;
}

export async function load<T>(url: string, target: Ref<T>, get: Get): Promise<T> {
    const show = (data: unknown) => { target.value = data as T; };
    follow(url, { show });
    const preload = takePreloaded(url);
    if (preload.found) {
        publish(url, preload.data);
        return preload.data as T;
    }
    if (cache.has(url)) {
        show(cache.get(url));
        fresh(url, get).catch(() => {});
        return target.value;
    }
    return await fresh(url, get) as T;
}

export function apply(refreshed: Record<string, unknown>) {
    generation += 1;
    Object.entries(refreshed).forEach(([url, value]) => { publish(url, value); });
}
