import { shallowRef } from 'vue';
import { requestAddresses } from '../infrastructure/api/checkout.ts';
import { addressAdvice, addressQuery, looksUp } from '../domain/addresses.ts';
import type { Address } from '../domain/salesTypes.ts';

export function useAddressLookup(url: string) {
    const advice = shallowRef<ReturnType<typeof addressAdvice>>(null);
    let verified: string | null = null;

    const lookUp = async (form: Address, country: string | null) => {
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
        suggest: async (form: Address, country: string | null) => (await lookUp(form, country)) ?? [],
        verify: async (form: Address, country: string | null) => {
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
