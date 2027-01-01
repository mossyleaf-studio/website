import { expect, test } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import ProductPage from './ProductPage.vue';
import type { Cents } from '../../../domain/cents.ts';
import { createSiteI18n } from '../../../i18n/site.ts';
import { CART, RESERVATION } from '../injections.ts';

const variant = (sku: string) => ({ sku, name: sku, price: 500 as Cents, available: 5, soldOut: false, state: 'inStock', format: null, option: null });
const data = { page: 'product' as const, title: 'Fox', description: [], price: 500 as Cents, priceNote: '', category: { key: 'stickers', label: 'Stickers', url: '/stickers' }, photos: [], variants: [variant('A'), variant('B')], soldOut: false, related: [] };

test.each([['the same option', 'A', true], ['another option', 'B', false]])('an add that ends on %s shows its message only there', async (_case, then, shown) => {
    let answer = (_outcome: { status: string; count: number }): void => undefined;
    const app = createApp({ render: () => h(ProductPage, { data, home: '/', cartUrl: '/cart' }) });
    app.provide(CART, { cart: ref({ lines: [], country: null }) } as never);
    app.provide(RESERVATION, { add: () => new Promise((resolve) => { answer = resolve; }) } as never);
    const root = document.body.appendChild(document.createElement('div'));
    app.use(createSiteI18n('en')).mount(root);

    root.querySelector<HTMLElement>('[data-test="add-to-cart"]')?.click();
    root.querySelector<HTMLInputElement>(`input[value="${then}"]`)?.click();
    await nextTick();
    answer({ status: 'added', count: 1 });
    await new Promise((resolve) => setTimeout(resolve));

    expect(root.querySelector('[data-test="cart-added"]') !== null).toBe(shown);
    app.unmount();
    root.remove();
});

test('each fact is a row after the collection, as plain text', () => {
    const facts = [{ label: 'Size', value: '<b>10:15</b>' }, { label: 'Finish', value: 'matte' }];
    const app = createApp({ render: () => h(ProductPage, { data: { ...data, collection: { ...data.category, label: 'Critters' }, facts }, home: '/', cartUrl: '/cart' }) });
    app.provide(CART, { cart: ref({ lines: [], country: null }) } as never);
    app.provide(RESERVATION, {} as never);
    const root = document.body.appendChild(document.createElement('div'));
    app.use(createSiteI18n('en')).mount(root);

    expect([...root.querySelectorAll('.product__facts dd')].map((value) => value.textContent.trim())).toEqual(['Critters', '<b>10:15</b>', 'matte']);
    app.unmount();
    root.remove();
});

test.each([['a name', { name: 'holo' }], ['two parts', { format: '15x15', option: 'green' }]])('a single variant with %s has no picker', (_case, parts) => {
    const app = createApp({ render: () => h(ProductPage, { data: { ...data, variants: [{ ...variant('A'), ...parts }] }, home: '/', cartUrl: '/cart' }) });
    app.provide(CART, { cart: ref({ lines: [], country: null }) } as never);
    app.provide(RESERVATION, {} as never);
    const root = document.body.appendChild(document.createElement('div'));
    app.use(createSiteI18n('en')).mount(root);

    expect(root.querySelectorAll('input[type="radio"]')).toHaveLength(0);
    app.unmount();
    root.remove();
});
