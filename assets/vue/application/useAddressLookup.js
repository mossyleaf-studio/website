import { shallowRef } from 'vue';
import { requestAddresses } from '../infrastructure/api/checkout.js';
import { addressAdvice, addressQuery, looksUp } from '../domain/addresses.js';

export function useAddressLookup(url) {
    const advice = shallowRef(null);
    let verified = null;

    const lookUp = async (form, country) => {
        const query = looksUp(country) ? addressQuery(form) : null;
        if (query === null) return null;
        try {
            return (await requestAddresses(url, query))?.suggestions ?? null;
        } catch {
            return null;
        }
    };

    return {
        advice,
        suggest: async (form, country) => (await lookUp(form, country)) ?? [],
        verify: async (form, country) => {
            const query = addressQuery(form);
            if (query === verified) return;
            verified = query;
            const found = await lookUp(form, country);
            if (found !== null && verified === query) advice.value = addressAdvice(form, found);
        },
        forget: () => {
            advice.value = null;
            verified = null;
        },
    };
}
