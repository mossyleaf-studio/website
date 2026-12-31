import { nextTick, shallowRef, watch } from 'vue';
import { reducedMotion, slideThrough, stillSliding } from './slide.ts';

interface Entry<T> { item: T; leaving: boolean }

interface Options<T> {
    rows: () => T[];
    view: () => unknown;
    bulk: () => boolean;
    root: () => Element | null | undefined;
    movers?: string;
}

const entriesOf = <T>(items: T[]): Entry<T>[] => items.map((item) => ({ item, leaving: false }));

export function useRowMotion<T extends { id: string }>({ rows, view, bulk, root, movers = 'tbody tr' }: Options<T>) {
    const shown = shallowRef(entriesOf(rows()));
    let generation = 0;
    let seen = view();
    let held = false;

    const lines = (): Iterable<HTMLElement> => root()?.querySelectorAll<HTMLElement>(movers) ?? [];
    const leavingLines = () => [...lines()].filter((line) => line.hasAttribute('inert'));

    async function closeGap(next: Entry<T>[]) {
        const gap = leavingLines().reduce((height, line) => height + line.getBoundingClientRect().height, 0);
        await slideThrough(root(), () => { shown.value = next; }, lines, gap);
        const refocus = held;
        held = false;
        if (!refocus || (document.activeElement && document.activeElement !== document.body)) return;
        (root()?.querySelector<HTMLElement>('[role="checkbox"]:not(:disabled)') ?? root()?.querySelector<HTMLElement>('button:not([aria-disabled="true"]), input:not([type="hidden"])'))?.focus();
    }

    async function remove(next: Entry<T>[], token: number) {
        const kept = new Map(next.map((entry) => [entry.item.id, entry]));
        const gone = (entry: Entry<T>) => entry.leaving || !kept.has(entry.item.id);
        if (!shown.value.some(gone)) {
            shown.value = next;
            return;
        }
        held ||= Boolean(root()?.contains(document.activeElement));
        shown.value = shown.value.flatMap((entry) => (gone(entry) ? [{ item: entry.item, leaving: true }] : [kept.get(entry.item.id) ?? entry]));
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
            void remove(next, token);
            return;
        }
        held = false;
        stillSliding(lines());
        shown.value = next;
    });

    return shown;
}
