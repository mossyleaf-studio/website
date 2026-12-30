import { getCurrentScope, onScopeDispose } from 'vue';

const cache = new Map();
const targets = new Map();
const holds = new Map();
const fetching = new Map();
let generation = 0;
let preloaded = null;

function takePreloaded(url) {
    if (preloaded === null) {
        const element = document.getElementById('app-preload');
        preloaded = new Map(element ? Object.entries(JSON.parse(element.textContent)) : []);
        element?.remove();
    }
    if (!preloaded.has(url)) return { found: false };
    const data = preloaded.get(url);
    preloaded.delete(url);
    return { found: true, data };
}

export function publish(url, data) {
    if (holds.get(url)?.()) return;
    cache.set(url, data);
    targets.get(url)?.forEach(({ target }) => { target.value = data; });
}

export const hold = (url, held) => holds.set(url, held);

export const followed = () => [...targets.keys()];

function follow(url, target) {
    if (!getCurrentScope()) return;
    const follower = { target };
    if (!targets.has(url)) targets.set(url, new Set());
    targets.get(url).add(follower);
    onScopeDispose(() => {
        targets.get(url).delete(follower);
        if (targets.get(url).size === 0) targets.delete(url);
    });
}

export function fresh(url, get) {
    if (!fetching.has(url)) {
        const startedAt = generation;
        const request = get(url)
            .then((data) => {
                if (startedAt === generation) publish(url, data);
                return cache.get(url) ?? data;
            })
            .finally(() => fetching.delete(url));
        fetching.set(url, request);
    }
    return fetching.get(url);
}

export async function load(url, target, get) {
    follow(url, target);
    const preload = takePreloaded(url);
    if (preload.found) {
        publish(url, preload.data);
        return preload.data;
    }
    if (cache.has(url)) {
        target.value = cache.get(url);
        fresh(url, get).catch(() => {});
        return target.value;
    }
    return fresh(url, get);
}

export function apply(refreshed) {
    generation += 1;
    Object.entries(refreshed).forEach(([url, value]) => publish(url, value));
}
