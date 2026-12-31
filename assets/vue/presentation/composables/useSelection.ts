import { computed, onScopeDispose, ref, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { headState, keepVisible, tick, tickAll } from '../../domain/selection.ts';

export const bulkProgress = ref<{ done: number; total: number } | null>(null);

const dialogOpen = () => document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
const KEEPS_ESCAPE = 'input, textarea, select, [role="listbox"], [role="menu"], [data-reka-popper-content-wrapper], .toast-host';

export function useSelection<T extends { id: string }>(visible: MaybeRefOrGetter<T[]>) {
    const ids = ref<string[]>([]);
    const locked = computed(() => bulkProgress.value !== null);
    const visibleIds = computed(() => toValue(visible).map((item) => item.id));
    const idsOf = (subset?: MaybeRefOrGetter<T[]>) => (subset ? toValue(subset).map((item) => item.id) : visibleIds.value);

    watch(visibleIds, (now) => { ids.value = keepVisible(ids.value, now); });

    const change = (next: string[]) => { if (!locked.value) ids.value = next; };
    const clear = () => change([]);

    function onKey(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.defaultPrevented || ids.value.length === 0 || dialogOpen()) return;
        if ((event.target as Partial<Element> | null)?.closest?.(KEEPS_ESCAPE)) return;
        clear();
    }

    window.addEventListener('keydown', onKey);
    onScopeDispose(() => window.removeEventListener('keydown', onKey));

    return {
        ids,
        locked,
        items: computed(() => toValue(visible).filter((item) => ids.value.includes(item.id))),
        count: computed(() => ids.value.length),
        has: (id: string) => ids.value.includes(id),
        set: (id: string, checked: boolean) => change(tick(ids.value, id, checked)),
        head: (subset?: MaybeRefOrGetter<T[]>) => headState(ids.value, idsOf(subset)),
        setAll: (checked: boolean, subset?: MaybeRefOrGetter<T[]>) => change(tickAll(ids.value, idsOf(subset), checked)),
        clear,
    };
}
