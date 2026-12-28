import { nextTick } from 'vue';
import { reducedMotion, slideThrough } from '../composables/slide.js';
import { canShift, pageOf, shift } from './products.js';

export function useReorder({ list, save, root, movers, locked, pager = null }) {
    const persist = (moved) => save(list.value.map((item) => item.id), moved);

    async function move(id, offset, control) {
        const at = list.value.findIndex((item) => item.id === id);
        if (locked() || !canShift(at, offset, list.value.length)) return;
        const target = pager ? pageOf(at + offset, pager.pageSize.value) : null;
        const staysOnPage = !pager || target === pager.page.value;
        const change = () => {
            list.value = shift(list.value, at, offset);
            pager?.goTo(target);
        };
        if (staysOnPage && !reducedMotion()) slideThrough(root.value, change, () => root.value.querySelectorAll(movers));
        else change();
        persist({ id, position: at + offset + 1 });
        await nextTick();
        await nextTick();
        root.value.querySelector(`[data-id="${CSS.escape(id)}"] ${control}`)?.focus();
    }

    return { move, persist };
}
