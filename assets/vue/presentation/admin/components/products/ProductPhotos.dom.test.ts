import { afterEach, assert, describe, expect, it, vi } from 'vitest';
import { createApp, h } from 'vue';
import { TooltipProvider } from 'reka-ui';
import ProductPhotos from './ProductPhotos.vue';
import { i18n } from '../../../../i18n/index.ts';
import { useProductPhotos } from '../../../../application/useProductPhotos.ts';
import { useProducts } from '../../../../application/useProducts.ts';
import { useToast, resetToastsForTests } from '../../../../application/useToast.ts';
import { toCents } from '../../../../domain/cents.ts';
import type { Product } from '../../../../domain/catalogueTypes.ts';

const settle = () => new Promise((resolve) => setTimeout(resolve));
const need = <T>(value: T | null | undefined): T => value ?? assert.fail('missing');
const whole = { reference: 'R', name: 'Card', displayName: 'Card', slug: 'card', titleFr: '', description: '', descriptionFr: '', facts: '', factsFr: '', retired: false, visible: true, picked: true, price: toCents(500), category: { id: 'c', name: 'c', label: '', labelFr: '' }, collection: null, variants: [], position: 0, onSale: true, preview: null };
const product = (ids: string): Product => ({ ...whole, id: 'p', title: 'Card', photos: ids.split('').map((id) => ({ id, url: `/${id}.png`, width: 1, height: 1, thumbUrl: `/${id}.png`, thumbWidth: 1, thumbHeight: 1 })) });
const answer = (data: unknown) => new Response(JSON.stringify(data));

async function open() {
    const writes: { ids: string; accept: (ids: string) => void; refuse: () => void }[] = [];
    let saved = 'abc';
    let online = true;
    vi.stubGlobal('fetch', (_url: string, { method, body }: RequestInit) => {
        if (method === 'GET') return online ? Promise.resolve(answer([product(saved)])) : Promise.reject(new Error('offline'));
        return new Promise<Response>((resolve, reject) => {
            writes.push({
                ids: typeof body === 'string' ? (JSON.parse(body) as { ids: string[] }).ids.join('') : String(method),
                accept: (ids) => { saved = ids; resolve(answer(product(ids))); },
                refuse: () => { online = false; reject(new Error('refused')); },
            });
        });
    });
    vi.spyOn(window, 'matchMedia').mockReturnValue(Object.assign(new EventTarget(), { matches: true, media: '', onchange: null, addListener: () => undefined, removeListener: () => undefined }));
    const [{ products, load }, { deletePhoto }] = [useProducts(), useProductPhotos()];
    products.value = [];
    await load();
    products.value = [product('abc')];
    const root = document.body.appendChild(document.createElement('div'));
    const mount = () => {
        const app = createApp({ render: () => h(TooltipProvider, () => h(ProductPhotos, { product: need(products.value[0]) })) });
        app.use(i18n).mount(root);
        return app;
    };
    let app = mount();
    const leave = () => app.unmount(), comeBack = () => { app = mount(); };
    const upload = async (...names: string[]) => {
        const input = need(root.querySelector('input[type="file"]'));
        Object.defineProperty(input, 'files', { configurable: true, value: names.map((name) => new File(['x'], name)) });
        input.dispatchEvent(new Event('change'));
        await settle();
    };
    const shown = () => [...root.querySelectorAll('img')].map((image) => image.getAttribute('src')?.[1]).join('');
    const press = async (label: string) => {
        const button = need(root.querySelector<HTMLElement>(`button[aria-label="${label}"]`));
        button.focus();
        button.click();
        await settle();
    };
    return { root, writes, shown, press, deletePhoto, leave, comeBack, upload };
}

describe('the order of the photos of a product', () => {
    let view: Awaited<ReturnType<typeof open>>;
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

        need(view.writes[0]).refuse();
        await settle();

        expect(view.shown()).toBe('abc');
        expect(useToast().toasts.map((toast) => toast.type)).toEqual(['error']);
        expect(view.root.contains(document.activeElement)).toBe(true);
        expect(need(document.activeElement).getAttribute('aria-disabled')).toBeNull();
    });

    it('keeps the latest order on screen while saves are sent one after the other', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.press('Move photo 2 down');
        expect(view.writes.map((write) => write.ids)).toEqual(['bac']);

        need(view.writes[0]).accept('bac');
        await settle();
        expect(view.shown()).toBe('bca');

        need(view.writes[1]).refuse();
        await settle();
        expect(view.shown()).toBe('bac');
    });

    it('sends a deletion after the pending order and ends on what is saved', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        void view.deletePhoto('p', 'a');
        await settle();
        expect(view.writes).toHaveLength(1);

        need(view.writes[0]).accept('bac');
        await settle();
        need(view.writes[1]).accept('bc');
        await settle();

        expect(view.shown()).toBe('bc');
    });

    it('ends on the last order when several quick moves are all accepted', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.press('Move photo 2 down');

        need(view.writes[0]).accept('bac');
        await settle();
        expect(need(view.writes[1]).ids).toBe('bca');
        need(view.writes[1]).accept('bca');
        await settle();

        expect(view.shown()).toBe('bca');
    });

    it('sends an upload after the pending order, keeps the focus and accepts a further move', async () => {
        view = await open();
        await view.press('Move photo 1 down');
        await view.upload('d.png', 'e.png');
        expect(view.writes).toHaveLength(1);
        const remove = need(view.root.querySelector<HTMLElement>('button[aria-label="Delete photo 1"]'));
        remove.focus();

        need(view.writes[0]).accept('bac');
        await settle();
        need(view.writes[1]).accept('bacd');
        await settle();
        expect(view.shown()).toBe('bacd');
        expect(document.activeElement).toBe(remove);

        need(view.writes[2]).accept('bacde');
        await settle();
        await view.press('Move photo 1 down');
        need(view.writes[3]).accept('abcde');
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

        need(view.writes[0])[outcome === 'accept' ? 'accept' : 'refuse']('bac');
        await settle();

        expect(view.shown()).toBe(saved);
        expect(useToast().toasts.some((toast) => toast.type === 'error')).toBe(outcome === 'refuse');
    });
});
