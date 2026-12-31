import { nextTick } from 'vue';
import { reducedMotion, slideThrough } from './slide.ts';
import { canShift, pageOf, shift } from '../../domain/products.ts';
import type { Ref } from 'vue';

interface Moved { id: string; position: number }

interface Options<T> {
    list: Ref<T[]>;
    save: (ids: string[], moved?: Moved) => unknown;
    root: Ref<Element | null | undefined>;
    movers: string;
    locked: () => boolean;
    pager?: { page: Ref<number>; pageSize: Ref<number>; goTo: (page: number) => void } | null;
}

export function useReorder<T extends { id: string }>({ list, save, root, movers, locked, pager = null }: Options<T>) {
    const persist = (moved?: Moved) => save(list.value.map((item) => item.id), moved);

    async function move(id: string, offset: number, control: string) {
        const at = list.value.findIndex((item) => item.id === id);
        if (locked() || !canShift(at, offset, list.value.length)) return;
        const target = pager ? pageOf(at + offset, pager.pageSize.value) : 1;
        const staysOnPage = !pager || target === pager.page.value;
        const change = () => {
            list.value = shift(list.value, at, offset);
            pager?.goTo(target);
        };
        if (staysOnPage && !reducedMotion()) void slideThrough(root.value, change, () => root.value?.querySelectorAll<HTMLElement>(movers) ?? []);
        else change();
        void persist({ id, position: at + offset + 1 });
        await nextTick();
        await nextTick();
        root.value?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"] ${control}`)?.focus();
    }

    return { move, persist };
}
