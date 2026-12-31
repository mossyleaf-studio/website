import { afterEach, expect, test, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { TooltipProvider } from 'reka-ui';
import CategoryNames from './CategoryNames.vue';
import CollectionSettings from './CollectionSettings.vue';
import { i18n } from '../../../../i18n/index.ts';
import { useCategories } from '../../../../application/useCategories.ts';
import { useCollections } from '../../../../application/useCollections.ts';
import { useToast, resetToastsForTests } from '../../../../application/useToast.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve));
const entry = (id) => ({ id, name: id, label: '', labelFr: '', shown: true, onSale: 0 });
let app;

afterEach(() => {
    app.unmount();
    document.body.innerHTML = '';
    resetToastsForTests();
    vi.unstubAllGlobals();
});

test.each([
    ['categories', CategoryNames, useCategories, 'category'],
    ['collections', CollectionSettings, useCollections, 'collection'],
])('a refused order of %s comes back and keeps the focus and the typed labels', async (plural, component, composable, one) => {
    let refuse;
    vi.stubGlobal('fetch', () => new Promise((resolve, reject) => { refuse = () => reject(new Error('refused')); }));
    const list = composable()[plural];
    list.value = ['a', 'b', 'c'].map(entry);
    const root = document.body.appendChild(document.createElement('div'));
    app = createApp({ render: () => h(TooltipProvider, () => h(component, { open: true })) });
    app.use(i18n).mount(root);
    await settle();
    const rows = () => [...document.querySelectorAll(`[data-${one}]`)].map((row) => row.dataset[one]).join('');
    const input = document.querySelector(`[data-${one}="b"] input`);
    input.value = 'typed';
    input.dispatchEvent(new Event('input'));
    const down = document.querySelectorAll(`[data-${one}="a"] [class$="__moves"] button`)[1];
    down.focus();

    down.click();
    await nextTick();
    expect(rows()).toBe('bac');
    refuse();
    await settle();

    expect(rows()).toBe('abc');
    expect(list.value.map((item) => item.id).join('')).toBe('abc');
    expect(useToast().toasts.map((toast) => toast.type)).toEqual(['error']);
    expect(document.querySelector(`[data-${one}="a"]`).contains(document.activeElement)).toBe(true);
    expect(document.querySelector(`[data-${one}="b"] input`).value).toBe('typed');
});
