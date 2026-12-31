import { afterEach, expect, test, vi } from 'vitest';
import { createApp, h, nextTick, type Component } from 'vue';
import { TooltipProvider } from 'reka-ui';
import CategoryNames from './CategoryNames.vue';
import CollectionSettings from './CollectionSettings.vue';
import { i18n } from '../../../../i18n/index.ts';
import { useCategories } from '../../../../application/useCategories.ts';
import { useCollections } from '../../../../application/useCollections.ts';
import { useToast, resetToastsForTests } from '../../../../application/useToast.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve));
const entry = (id: string) => ({ id, name: id, label: '', labelFr: '', shown: true, onSale: 0, position: 0 });
let app: ReturnType<typeof createApp>;

afterEach(() => {
    app.unmount();
    document.body.innerHTML = '';
    resetToastsForTests();
    vi.unstubAllGlobals();
});

const found = <T extends Element>(selector: string) => {
    const element = document.querySelector<T>(selector);
    if (!element) throw new Error(`Nothing matches ${selector}`);
    return element;
};

test.each([
    ['category', CategoryNames as Component, () => useCategories().categories],
    ['collection', CollectionSettings as Component, () => useCollections().collections],
])('a refused order of %s entries comes back and keeps the focus and the typed labels', async (one, component, listOf) => {
    let refuse = (): void => undefined;
    vi.stubGlobal('fetch', () => new Promise((_resolve, reject) => { refuse = () => { reject(new Error('refused')); }; }));
    const list = listOf();
    list.value = ['a', 'b', 'c'].map(entry);
    const root = document.body.appendChild(document.createElement('div'));
    app = createApp({ render: () => h(TooltipProvider, () => h(component, { open: true })) });
    app.use(i18n).mount(root);
    await settle();
    const rows = () => [...document.querySelectorAll<HTMLElement>(`[data-${one}]`)].map((row) => row.dataset[one]).join('');
    const input = found<HTMLInputElement>(`[data-${one}="b"] input`);
    input.value = 'typed';
    input.dispatchEvent(new Event('input'));
    const down = found<HTMLElement>(`[data-${one}="a"] [class$="__moves"] button:last-of-type`);
    down.focus();

    down.click();
    await nextTick();
    expect(rows()).toBe('bac');
    refuse();
    await settle();

    expect(rows()).toBe('abc');
    expect(list.value.map((item) => item.id).join('')).toBe('abc');
    expect(useToast().toasts.map((toast) => toast.type)).toEqual(['error']);
    expect(found(`[data-${one}="a"]`).contains(document.activeElement)).toBe(true);
    expect(found<HTMLInputElement>(`[data-${one}="b"] input`).value).toBe('typed');
});
