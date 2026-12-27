import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useRowMotion } from './useRowMotion.js';

const rowsOf = (...ids) => ids.map((id) => ({ id }));
const ids = (shown) => shown.value.map((entry) => `${entry.item.id}${entry.leaving ? ' leaving' : ''}`);

function motion(bulk) {
    window.matchMedia = vi.fn(() => ({ matches: false }));
    const rows = ref(rowsOf('a', 'b', 'c'));
    const view = ref('1');
    const shown = useRowMotion({ rows: () => rows.value, view: () => view.value, bulk: () => bulk, root: () => null });
    return { rows, view, shown };
}

describe('useRowMotion', () => {
    it('keeps a row a bulk action removes until it has faded', async () => {
        const { rows, shown } = motion(true);
        rows.value = rowsOf('a', 'c');
        await nextTick();
        expect(ids(shown)).toEqual(['a', 'b leaving', 'c']);
        await new Promise((resolve) => setTimeout(resolve));
        expect(ids(shown)).toEqual(['a', 'c']);
    });

    it('shows any other change at once', async () => {
        const quiet = motion(false);
        quiet.rows.value = rowsOf('a');
        await nextTick();
        expect(ids(quiet.shown)).toEqual(['a']);

        const otherView = motion(true);
        otherView.view.value = '2';
        otherView.rows.value = rowsOf('c');
        await nextTick();
        expect(ids(otherView.shown)).toEqual(['c']);
    });
});
