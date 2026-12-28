import { nextTick, shallowRef, watch } from 'vue';
import { reducedMotion, slideThrough, stillSliding } from './slide.js';

const entriesOf = (items) => items.map((item) => ({ item, leaving: false }));

export function useRowMotion({ rows, view, bulk, root, movers = 'tbody tr' }) {
    const shown = shallowRef(entriesOf(rows()));
    let generation = 0;
    let seen = view();
    let held = false;

    const lines = () => root()?.querySelectorAll(movers) ?? [];
    const leavingLines = () => [...lines()].filter((line) => line.hasAttribute('inert'));

    async function closeGap(next) {
        const gap = leavingLines().reduce((height, line) => height + line.getBoundingClientRect().height, 0);
        await slideThrough(root(), () => { shown.value = next; }, lines, gap);
        const refocus = held;
        held = false;
        if (!refocus || (document.activeElement && document.activeElement !== document.body)) return;
        (root()?.querySelector('[role="checkbox"]:not(:disabled)') ?? root()?.querySelector('button:not([aria-disabled="true"]), input:not([type="hidden"])'))?.focus();
    }

    async function remove(next, token) {
        const kept = new Map(next.map((entry) => [entry.item.id, entry]));
        const gone = (entry) => entry.leaving || !kept.has(entry.item.id);
        if (!shown.value.some(gone)) {
            shown.value = next;
            return;
        }
        held ||= Boolean(root()?.contains(document.activeElement));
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
        held = false;
        stillSliding(lines());
        shown.value = next;
    });

    return shown;
}
