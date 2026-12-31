import { centsBetween } from './cents.ts';
import type { Quote } from './salesTypes.ts';

export const chosenCountry = (stored: string | null, countries: { code: string }[], fallback: string | null) => [stored, fallback].find((code) => countries.some((country) => country.code === code)) ?? null;

export function shippingState({ shipping, deliverable }: Pick<Quote, 'shipping' | 'deliverable'>) {
    if (shipping === null) return 'choose';
    if (!deliverable) return 'undeliverable';
    return shipping.free || shipping.price === 0 ? 'free' : 'priced';
}

export const missingForFree = (quote: Pick<Quote, 'shipping' | 'deliverable' | 'goods'>) => {
    const freeFrom = quote.shipping?.freeFrom ?? null;

    return shippingState(quote) === 'priced' && freeFrom !== null ? centsBetween(freeFrom, quote.goods) : null;
};
