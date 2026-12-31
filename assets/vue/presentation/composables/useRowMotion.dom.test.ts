import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { useRowMotion } from './useRowMotion.ts';

const rowsOf = (...ids: string[]) => ids.map((id) => ({ id }));
const ids = (shown: { value: { item: { id: string }; leaving: boolean }[] }) => shown.value.map((entry) => `${entry.item.id}${entry.leaving ? ' leaving' : ''}`);

function motion(bulk: boolean) {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList);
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

    it('gives the focus to a control left when a second update lands during the fade', async () => {
        vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList);
        const root = document.body.appendChild(document.createElement('div'));
        root.innerHTML = '<button id="gone">a</button><button id="kept">b</button>';
        const gone = root.querySelector<HTMLElement>('#gone') ?? expect.fail('No button.');
        const rows = ref(rowsOf('a', 'b'));
        useRowMotion({ rows: () => rows.value, view: () => '1', bulk: () => true, root: () => root, movers: 'p' });
        gone.focus();
        rows.value = rowsOf('b');
        await Promise.resolve();
        gone.remove();
        rows.value = rowsOf('b');
        await new Promise((resolve) => setTimeout(resolve));
        expect(document.activeElement?.id).toBe('kept');
        root.remove();
    });

    it('measures only the movers it is given', async () => {
        vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false } as MediaQueryList);
        const root = document.createElement('div');
        const queried = vi.spyOn(root, 'querySelectorAll');
        const rows = ref(rowsOf('a', 'b'));
        useRowMotion({ rows: () => rows.value, view: () => '1', bulk: () => true, root: () => root, movers: '.card' });
        rows.value = rowsOf('b');
        await new Promise((resolve) => setTimeout(resolve));
        expect(queried).toHaveBeenCalledWith('.card');
    });
});
