import type { Order } from './salesTypes.ts';

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

type Tab = 'toShip' | 'shipped' | 'other';

const TAB_OF: Partial<Record<string, Tab>> = { paid: 'toShip', shipped: 'shipped' };
const TONE_OF: Partial<Record<string, 'warning' | 'success' | 'danger'>> = { paid: 'warning', shipped: 'success', failed: 'danger', cancelled: 'danger' };
const UNPAID = ['pending', 'failed', 'expired'];

export const TABS: Tab[] = ['toShip', 'shipped', 'other'];

export const tabOf = (status: string) => TAB_OF[status] ?? 'other';

export const statusTone = (status: string) => TONE_OF[status] ?? 'neutral';

export function tabCounts(orders: Pick<Order, 'status'>[]) {
    const counts = { toShip: 0, shipped: 0, other: 0 };
    orders.forEach((order) => { counts[tabOf(order.status)] += 1; });
    return counts;
}

export const ordersOfTab = <T extends Pick<Order, 'status'>>(orders: T[], tab: Tab) => orders.filter((order) => tabOf(order.status) === tab);

export function searchOrders<T extends Pick<Order, 'reference' | 'name' | 'email'>>(orders: T[], query: string) {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return orders.filter((order) => {
        const haystack = plain(`${order.reference} ${order.name} ${order.email}`);
        return words.every((word) => haystack.includes(word));
    });
}

export function actionsFor(order: Pick<Order, 'status' | 'hasCheckout' | 'test'>) {
    return [
        order.status === 'paid' && 'ship',
        (order.status === 'paid' || order.status === 'shipped') && 'cancel',
        UNPAID.includes(order.status) && order.hasCheckout && 'checkPayment',
        order.test && 'delete',
    ].filter((action) => action !== false);
}

export const shipSkip = (order: Pick<Order, 'status'>) => (order.status === 'paid' ? null : 'notPaid');

export function deleteSkip(order: Pick<Order, 'status' | 'test'>) {
    if (!order.test) return 'notTest';
    return order.status === 'pending' ? 'checkoutOpen' : null;
}

export function mailtoOf(email: string) {
    const at = email.lastIndexOf('@');
    return `mailto:${encodeURIComponent(email.slice(0, at))}@${encodeURIComponent(email.slice(at + 1))}`;
}

export function addressLines(order: Pick<Order, 'name' | 'line1' | 'line2' | 'postalCode' | 'city' | 'region'>, country: string) {
    return [order.name, order.line1, order.line2, `${order.postalCode} ${order.city}`, order.region, country].filter(Boolean);
}
