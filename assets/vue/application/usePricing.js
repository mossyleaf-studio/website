import { computed, ref, shallowRef, watch } from 'vue';
import { requestQuote } from '../infrastructure/api/checkout.js';
import { pricedLines } from '../domain/cart.js';
import { chosenCountry } from '../domain/shipping.js';
import { failureOf } from './failureOf.js';

export function usePricing(cart, reservation, { quoteUrl, countries, defaultCountry }, { emptied, changed } = {}) {
    const quote = shallowRef(null);
    const pending = ref(false);
    const failure = ref(null);
    const country = computed({
        get: () => chosenCountry(cart.cart.value.country, countries, defaultCountry),
        set: (code) => cart.setCountry(code),
    });
    const request = computed(() => JSON.stringify({ lines: cart.cart.value.lines.map(({ sku, quantity }) => ({ sku, quantity })), country: country.value, cart: reservation.id.value ?? undefined }));
    const basis = computed(() => {
        const { lines, country } = JSON.parse(request.value);

        return JSON.stringify({ lines, country });
    });
    let priced = null;
    if (changed) watch(basis, (current) => current !== priced && changed());
    const lines = computed(() => (quote.value ? pricedLines(cart.cart.value, quote.value) : []));

    const price = async (adopted) => {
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
