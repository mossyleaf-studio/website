import { computed, ref, shallowRef, watch } from 'vue';
import { requestQuote } from '../infrastructure/api/checkout.ts';
import { pricedLines } from '../domain/cart.ts';
import { chosenCountry } from '../domain/shipping.ts';
import { failureOf } from './failureOf.ts';
import type { Quote } from '../domain/salesTypes.ts';
import type { useCart } from './useCart.ts';
import type { useReservation } from './useReservation.ts';

type Shop = { quoteUrl: string; countries: { code: string }[]; defaultCountry: string | null };

export function usePricing(cart: ReturnType<typeof useCart>, reservation: ReturnType<typeof useReservation>, { quoteUrl, countries, defaultCountry }: Shop, { emptied, changed }: { emptied?: () => void; changed?: () => unknown } = {}) {
    const quote = shallowRef<Quote | null>(null);
    const pending = ref(false);
    const failure = ref<'tooMany' | 'other' | null>(null);
    const country = computed({
        get: () => chosenCountry(cart.cart.value.country, countries, defaultCountry),
        set: (code: string | null) => cart.setCountry(code),
    });
    const request = computed(() => JSON.stringify({ lines: cart.cart.value.lines.map(({ sku, quantity }) => ({ sku, quantity })), country: country.value, cart: reservation.id.value ?? undefined }));
    const basis = computed(() => {
        const { lines, country } = JSON.parse(request.value) as { lines: unknown; country: unknown };

        return JSON.stringify({ lines, country });
    });
    let priced: string | null = null;
    if (changed) watch(basis, (current) => { if (current !== priced) changed(); });
    const lines = computed(() => (quote.value ? pricedLines(cart.cart.value, quote.value) : []));

    const price = async (adopted?: (answer: Quote) => void) => {
        const sent = request.value;
        priced = basis.value;
        try {
            const answer = await requestQuote(quoteUrl, JSON.parse(sent));
            if (sent !== request.value) return null;
            if (emptied && answer.lines.length === 0) {
                emptied();
                return null;
            }
            quote.value = answer;
            reservation.settle(answer);
            priced = basis.value;
            adopted?.(answer);
            pending.value = false;
            return answer;
        } catch (error) {
            if (sent !== request.value) return null;
            failure.value = failureOf(error);
            pending.value = false;
            return null;
        }
    };

    return { country, request, quote, lines, pending, failure, price };
}
