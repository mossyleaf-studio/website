import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';
import { TooltipProvider } from 'reka-ui';
import ProductPhotos from './ProductPhotos.vue';
import { i18n } from '../../../../i18n/index.ts';
import { useProductPhotos } from '../../../../application/useProductPhotos.ts';
import { useProducts } from '../../../../application/useProducts.ts';
import { useToast, resetToastsForTests } from '../../../../application/useToast.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve));
const whole = { reference: 'R', name: 'Card', displayName: 'Card', slug: 'card', titleFr: '', description: '', descriptionFr: '', retired: false, visible: true, picked: true, price: 500, category: {}, variants: [] };
const product = (ids) => ({ ...whole, id: 'p', title: 'Card', photos: ids.split('').map((id) => ({ id, thumbUrl: `/${id}.png` })) });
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
    const { products, load } = useProducts();
    const { deletePhoto } = useProductPhotos();
    products.value = [];
    await load();
    products.value = [product('abc')];
    const root = document.body.appendChild(document.createElement('div'));
    const mount = () => {
        const app = createApp({ render: () => h(TooltipProvider, () => h(ProductPhotos, { product: products.value[0] })) });
        app.use(i18n).mount(root);
        return app;
    };
    let app = mount();
    const leave = () => app.unmount();
    const comeBack = () => { app = mount(); };
    const upload = async (...names) => {
        const input = root.querySelector('input[type="file"]');
        Object.defineProperty(input, 'files', { configurable: true, value: names.map((name) => new File(['x'], name)) });
        input.dispatchEvent(new Event('change'));
        await settle();
    };
    const shown = () => [...root.querySelectorAll('img')].map((image) => image.getAttribute('src')[1]).join('');
    const press = async (label) => {
        const button = root.querySelector(`button[aria-label="${label}"]`);
        button.focus();
        button.click();
        await settle();
    };
    return { root, writes, shown, press, deletePhoto, leave, comeBack, upload };
}

describe('the order of the photos of a product', () => {
    let view;

    afterEach(() => {
        view.leave();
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

    it('ends on the last order when several quick moves are all accepted', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.press('Move photo 2 down');

        view.writes[0].accept('bac');
        await settle();
        expect(view.writes[1].ids).toBe('bca');
        view.writes[1].accept('bca');
        await settle();

        expect(view.shown()).toBe('bca');
    });

    it('sends an upload after the pending order, keeps the focus and accepts a further move', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.upload('d.png', 'e.png');
        expect(view.writes).toHaveLength(1);
        const remove = view.root.querySelector('button[aria-label="Delete photo 1"]');
        remove.focus();

        view.writes[0].accept('bac');
        await settle();
        view.writes[1].accept('bacd');
        await settle();
        expect(view.shown()).toBe('bacd');
        expect(document.activeElement).toBe(remove);

        view.writes[2].accept('bacde');
        await settle();
        await view.press('Move photo 1 down');
        view.writes[3].accept('abcde');
        await settle();

        expect(view.shown()).toBe('abcde');
    });

    it.each([
        ['accept', 'bac'],
        ['refuse', 'abc'],
    ])('shows the pending order on coming back to the page, then the saved one on %s', async (outcome, saved) => {
        view = await open();
        await view.press('Move photo 1 down');
        view.leave();
        view.comeBack();
        expect(view.shown()).toBe('bac');

        view.writes[0][outcome]('bac');
        await settle();

        expect(view.shown()).toBe(saved);
        expect(useToast().toasts.some((toast) => toast.type === 'error')).toBe(outcome === 'refuse');
    });
});
