import { expect } from '@playwright/test';
import { addProducts, removeAddedProducts } from './orders.js';

export const LONG_NAME = 'Anticonstitutionnellement_autocollants_holographiques_v2_final';
const inDays = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

async function send(request, method, url, options = {}) {
    const response = await request.fetch(url, { method, ...options });
    expect(response.ok(), `${method} ${url} answered ${response.status()}`).toBe(true);
    return response;
}

async function placePaidOrder(request, sku) {
    const lines = [{ sku, quantity: 1 }];
    const { total } = await (await send(request, 'POST', '/beta/api/shop/en/quote', { data: { lines, country: 'FR' } })).json();
    const delivery = { email: 'camille@example.test', name: LONG_NAME, line1: LONG_NAME, line2: LONG_NAME, postalCode: '69001', city: LONG_NAME, terms: true };
    const placed = await (await send(request, 'POST', '/beta/api/shop/en/orders', { data: { lines, country: 'FR', expectedTotal: total, ...delivery } })).json();
    await send(request, 'POST', placed.paymentUrl, { form: { outcome: 'pay' } });
    const orders = await (await send(request, 'GET', '/api/admin/orders')).json();
    return { ...placed, id: orders.find((order) => order.reference === placed.reference).id };
}

export async function addWorstCase(request) {
    await addProducts(request, 1, LONG_NAME);
    const products = await (await send(request, 'GET', '/api/admin/products')).json();
    const { id, slug, variants } = products.find((product) => product.name === LONG_NAME);
    await send(request, 'PUT', `/api/admin/products/${id}`, { data: { title: LONG_NAME, titleFr: LONG_NAME, description: LONG_NAME, descriptionFr: LONG_NAME, facts: `${LONG_NAME}: ${LONG_NAME}`, factsFr: `${LONG_NAME}: ${LONG_NAME}`, slug } });
    await send(request, 'PUT', `/api/admin/products/${id}/pick`);
    const link = await (await send(request, 'POST', '/api/admin/links', { data: { title: LONG_NAME.slice(0, 60), description: LONG_NAME, url: `https://example.com/${LONG_NAME}`, tape: 'leaf' } })).json();
    const convention = await (await send(request, 'POST', '/api/admin/conventions', { data: { name: LONG_NAME, place: LONG_NAME, startsOn: inDays(5), endsOn: inDays(6), url: `https://example.com/${LONG_NAME}`, note: LONG_NAME, noteFr: LONG_NAME } })).json();
    const order = await placePaidOrder(request, variants[0].sku);
    const renamed = [];
    for (const kind of ['collections', 'categories']) {
        const [first] = await (await send(request, 'GET', `/api/admin/${kind}`)).json();
        const url = `/api/admin/${kind}/${first.id}`;
        await send(request, 'PUT', url, { data: { label: LONG_NAME.slice(0, 60), labelFr: LONG_NAME.slice(0, 60) } });
        renamed.push({ url, data: { label: first.label, labelFr: first.labelFr } });
    }
    return {
        renamed,
        sku: variants[0].sku,
        created: [`/api/admin/orders/${order.id}`, `/api/admin/links/${link.id}`, `/api/admin/conventions/${convention.id}`],
        paths: {
            product: `/beta/en/shop/${slug}`,
            'customer order': new URL(order.statusUrl, 'http://php-e2e').pathname,
            order: `/admin/orders/${order.id}`,
            'admin product': `/admin/products/${id}`,
        },
    };
}

export async function removeWorstCase(request, created, renamed = []) {
    for (const { url, data } of renamed) await send(request, 'PUT', url, { data });
    for (const url of created) await send(request, 'DELETE', url);
    await removeAddedProducts(request);
}
