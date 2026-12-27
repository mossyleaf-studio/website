import { nextTick, shallowRef, watch } from 'vue';
import { reducedMotion, slideThrough, stillSliding } from './slide.js';

const entriesOf = (items) => items.map((item) => ({ item, leaving: false }));

export function useRowMotion({ rows, view, bulk, root }) {
    const shown = shallowRef(entriesOf(rows()));
    let generation = 0;
    let seen = view();

    const lines = () => root()?.querySelectorAll('tbody tr') ?? [];
    const leavingLines = () => [...root()?.querySelectorAll('tbody tr[inert]') ?? []];

    async function closeGap(next) {
        const gap = leavingLines().reduce((height, line) => height + line.getBoundingClientRect().height, 0);
        const held = root()?.contains(document.activeElement);
        await slideThrough(root(), () => { shown.value = next; }, lines, gap);
        if (!held || (document.activeElement && document.activeElement !== document.body)) return;
        (root()?.querySelector('[role="checkbox"]:not(:disabled)') ?? root()?.querySelector('button:not([aria-disabled="true"])'))?.focus();
    }

    async function remove(next, token) {
        const kept = new Map(next.map((entry) => [entry.item.id, entry]));
        const gone = (entry) => entry.leaving || !kept.has(entry.item.id);
        if (!shown.value.some(gone)) {
            shown.value = next;
            return;
        }
        shown.value = shown.value.flatMap((entry) => (gone(entry) ? [{ item: entry.item, leaving: true }] : [kept.get(entry.item.id)]));
        await nextTick();
        await Promise.allSettled(leavingLines().flatMap((line) => line.getAnimations()).map((animation) => animation.finished));
        if (token === generation) await closeGap(next);
    }

    watch(rows, (items) => {
        const token = ++generation;
        const next = entriesOf(items);
        const sameView = seen === view();
        seen = view();
        if (shown.value.length && sameView && bulk() && !reducedMotion()) {
            remove(next, token);
            return;
        }
        stillSliding(lines());
        shown.value = next;
    });

    return shown;
}
