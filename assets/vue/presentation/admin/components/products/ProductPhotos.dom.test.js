import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';
import { TooltipProvider } from 'reka-ui';
import ProductPhotos from './ProductPhotos.vue';
import { i18n } from '../../../../i18n/index.js';
import { useProducts } from '../../../../admin/useShop.js';
import { useToast, resetToastsForTests } from '../../../../composables/useToast.js';

const settle = () => new Promise((resolve) => setTimeout(resolve));
const photo = (id) => ({ id, thumbUrl: `/${id}.png` });
const product = (ids) => ({ id: 'p', title: 'Card', photos: ids.split('').map(photo) });
const answer = (data) => new Response(JSON.stringify(data));

async function open() {
    const writes = [];
    let saved = 'abc';
    let online = true;
    vi.stubGlobal('fetch', (url, { method, body }) => {
        if (method === 'GET') return online ? Promise.resolve(answer([product(saved)])) : Promise.reject(new Error('offline'));
        return new Promise((resolve, reject) => {
            writes.push({
                ids: typeof body === 'string' ? JSON.parse(body).ids.join('') : method,
                accept: (ids) => { saved = ids; resolve(answer(product(ids))); },
                refuse: () => { online = false; reject(new Error('refused')); },
            });
        });
    });
    window.matchMedia = () => ({ matches: true });
    const { products, load, deletePhoto } = useProducts();
    products.value = [];
    await load();
    products.value = [product('abc')];
    const root = document.body.appendChild(document.createElement('div'));
    const app = createApp({ render: () => h(TooltipProvider, () => h(ProductPhotos, { product: products.value[0] })) });
    app.use(i18n).mount(root);
    const shown = () => [...root.querySelectorAll('img')].map((image) => image.getAttribute('src')[1]).join('');
    const press = async (label) => {
        const button = root.querySelector(`button[aria-label="${label}"]`);
        button.focus();
        button.click();
        await settle();
    };
    return { app, root, writes, shown, press, deletePhoto };
}

describe('the order of the photos of a product', () => {
    let view;

    afterEach(() => {
        view.app.unmount();
        view.root.remove();
        resetToastsForTests();
        vi.unstubAllGlobals();
    });

    it('goes back to the last saved order when it is refused, even offline', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        expect(view.shown()).toBe('bac');

        view.writes[0].refuse();
        await settle();

        expect(view.shown()).toBe('abc');
        expect(useToast().toasts.map((toast) => toast.type)).toEqual(['error']);
        expect(view.root.contains(document.activeElement)).toBe(true);
        expect(document.activeElement.getAttribute('aria-disabled')).toBeNull();
    });

    it('keeps the latest order on screen while saves are sent one after the other', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.press('Move photo 2 down');
        expect(view.writes.map((write) => write.ids)).toEqual(['bac']);

        view.writes[0].accept('bac');
        await settle();
        expect(view.shown()).toBe('bca');

        view.writes[1].refuse();
        await settle();
        expect(view.shown()).toBe('bac');
    });

    it('sends a deletion after the pending order and ends on what is saved', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        view.deletePhoto('p', 'a');
        await settle();
        expect(view.writes).toHaveLength(1);

        view.writes[0].accept('bac');
        await settle();
        view.writes[1].accept('bc');
        await settle();

        expect(view.shown()).toBe('bc');
    });
});
