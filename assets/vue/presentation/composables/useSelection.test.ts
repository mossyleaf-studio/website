import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, ref, type EffectScope, type Ref } from 'vue';
import { useSelection } from './useSelection.ts';

type Handler = (event: unknown) => void;

let handlers: Partial<Record<string, Handler>>;
let dialog: boolean;
let scope: EffectScope;

beforeEach(() => {
    handlers = {};
    dialog = false;
    vi.stubGlobal('window', {
        addEventListener: (type: string, handler: Handler) => { handlers[type] = handler; },
        removeEventListener: (type: string) => { handlers = Object.fromEntries(Object.entries(handlers).filter(([name]) => name !== type)); },
    });
    vi.stubGlobal('document', { querySelector: () => (dialog ? {} : null) });
    scope = effectScope();
});

afterEach(() => {
    scope.stop();
});

const escape = (target: object = { closest: () => null }) => handlers['keydown']?.({ key: 'Escape', defaultPrevented: false, target });

function selectionOf(rows: Ref<{ id: string }[]>) {
    return scope.run(() => useSelection(rows)) ?? expect.fail('No scope.');
}

describe('useSelection', () => {
    it('drops the ticked items that leave the visible list', async () => {
        const rows = ref([{ id: 'a' }, { id: 'b' }]);
        const selection = selectionOf(rows);
        selection.setAll(true);
        rows.value = [{ id: 'b' }];
        await nextTick();
        expect(selection.ids.value).toEqual(['b']);
        expect(selection.head()).toBe(true);
    });

    it('clears on Escape, but not behind an open dialog', () => {
        const selection = selectionOf(ref([{ id: 'a' }]));
        selection.set('a', true);
        dialog = true;
        escape();
        expect(selection.count.value).toBe(1);
        dialog = false;
        escape();
        expect(selection.count.value).toBe(0);
    });

    it('keeps the selection when Escape closes a list box or leaves a field', () => {
        const selection = selectionOf(ref([{ id: 'a' }]));
        selection.set('a', true);
        for (const kept of ['input', 'textarea', 'select', '[role="listbox"]']) {
            escape({ closest: (selector: string) => (selector.split(', ').includes(kept) ? {} : null) });
            expect(selection.count.value, kept).toBe(1);
        }
    });

    it('stops listening once its page is gone', () => {
        selectionOf(ref([]));
        scope.stop();
        expect(handlers['keydown']).toBeUndefined();
    });
});
