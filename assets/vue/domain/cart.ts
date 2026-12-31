import { lineTotalOf } from './cents.ts';
import type { Cart, CartLine, QuoteLine } from './salesTypes.ts';

export interface HeldCart { id: string; until: number | null }

export const CART_KEY = 'mossyleaf.cart';
export const PLACED_KEY = 'mossyleaf.placed';
export const PLACED_URL_KEY = 'mossyleaf.placedUrl';
export const RESERVATION_KEY = 'mossyleaf.reservation';
export const MAX_QUANTITY = 10;
export const MAX_LINES = 30;

const MAX_SKU = 320;
const CART_ID = /^[0-9a-f]{32}$/;

export const emptyCart = (): Cart => ({ lines: [], country: null });

const bounded = (quantity: number, limit = MAX_QUANTITY) => Math.min(limit, MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1));

const fieldsOf = (value: unknown): Partial<Record<string, unknown>> => (typeof value === 'object' && value !== null ? { ...value } : {});

const parsed = (stored: string | null): unknown => (stored === null ? null : JSON.parse(stored));

const isLine = (line: unknown): line is CartLine => {
    const { sku, quantity } = fieldsOf(line);

    return typeof sku === 'string' && sku !== '' && sku.length <= MAX_SKU && Number.isFinite(quantity);
};

export function addLine(cart: Cart, { sku, quantity }: CartLine, limit = MAX_QUANTITY): Cart {
    if (limit < 1) return cart;
    if (cart.lines.some((line) => line.sku === sku)) {
        return { ...cart, lines: cart.lines.map((line) => (line.sku === sku ? { sku, quantity: Math.max(line.quantity, bounded(line.quantity + bounded(quantity), limit)) } : line)) };
    }
    if (cart.lines.length >= MAX_LINES) return cart;

    return { ...cart, lines: [...cart.lines, { sku, quantity: bounded(quantity, limit) }] };
}

export const setQuantity = (cart: Cart, sku: string, quantity: number): Cart => ({ ...cart, lines: cart.lines.map((line) => (line.sku === sku ? { sku, quantity: bounded(quantity) } : line)) });

export const removeLine = (cart: Cart, sku: string): Cart => ({ ...cart, lines: cart.lines.filter((line) => line.sku !== sku) });

export const setCountry = (cart: Cart, country: string | null): Cart => ({ ...cart, country });

export const cartUnits = (cart: Cart) => cart.lines.reduce((units, line) => units + line.quantity, 0);

export function readCart(stored: string | null): Cart {
    let value: Partial<Record<string, unknown>>;
    try {
        value = fieldsOf(parsed(stored));
    } catch {
        return emptyCart();
    }
    const { lines, country: chosen } = value;
    if (!Array.isArray(lines)) return emptyCart();

    const country = typeof chosen === 'string' && /^[A-Z]{2}$/.test(chosen) ? chosen : null;

    return lines.filter(isLine).reduce<Cart>((cart, line) => addLine(cart, line), { lines: [], country });
}

export const settle = (cart: Cart, quote: { lines: readonly CartLine[] }): Cart => ({ ...cart, lines: quote.lines.map(({ sku, quantity }) => ({ sku, quantity })) });

export const pricedLines = (cart: Cart, quote: { lines: QuoteLine[] }): QuoteLine[] =>
    cart.lines.flatMap(({ sku, quantity }) => {
        const line = quote.lines.find((entry) => entry.sku === sku);
        return line ? [{ ...line, quantity, lineTotal: lineTotalOf(line.unitPrice, quantity) }] : [];
    });

export function issueNames(issues: { type: string; title: string | null }[], type: string) {
    const mine = issues.filter((issue) => issue.type === type);

    return { titles: [...new Set(mine.flatMap((issue) => (issue.title ? [issue.title] : [])))], unnamed: mine.filter((issue) => !issue.title).length };
}

export const newCartId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');

export function readReservation(stored: string | null): HeldCart | null {
    let value: Partial<Record<string, unknown>>;
    try {
        value = fieldsOf(parsed(stored));
    } catch {
        return null;
    }
    const { id, until } = value;

    return typeof id === 'string' && CART_ID.test(id) ? { id, until: typeof until === 'number' && Number.isFinite(until) ? until : null } : null;
}

export const reservationDue = (cart: Cart, reservation: HeldCart | null, now: number) => cart.lines.length > 0 && !(typeof reservation?.until === 'number' && now < reservation.until);

export const quantityOf = (lines: readonly CartLine[], sku: string) => lines.find((line) => line.sku === sku)?.quantity ?? 0;

export const differsFrom = (cart: Cart, reserved: readonly CartLine[]) => cart.lines.length !== reserved.length || cart.lines.some((line) => quantityOf(reserved, line.sku) !== line.quantity);

export const keepReserved = (cart: Cart, reserved: readonly CartLine[], sent: readonly CartLine[] = cart.lines): Cart => ({
    ...cart,
    lines: cart.lines.flatMap(({ sku, quantity }) => {
        const kept = quantity === quantityOf(sent, sku) ? Math.min(quantity, quantityOf(reserved, sku)) : quantity;
        return kept > 0 ? [{ sku, quantity: kept }] : [];
    }),
});
