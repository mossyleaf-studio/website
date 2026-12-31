import { ref } from 'vue';
import { requestOrder } from '../infrastructure/api/checkout.ts';
import { serverErrors } from '../domain/checkoutValidation.ts';
import { failureOf } from './failureOf.ts';
import type { ApiError } from '../domain/apiError.ts';

type PlacedStore = { placedUrl: () => string | null };

function refusal(error: unknown, placedOrder: PlacedStore) {
    const api = error as Partial<ApiError> | null;
    const fields = api?.status === 422 ? serverErrors(api.violations as ApiError['violations']) : {};
    if (Object.keys(fields).length) return { outcome: 'fields' as const, fields };
    if (api?.code === 'sales.empty_cart') return { outcome: 'empty' as const };
    if (api?.code === 'sales.order_awaiting_payment') return { outcome: 'waiting' as const, statusUrl: placedOrder.placedUrl() };
    if (api?.status === 409 || api?.status === 422) return { outcome: 'outdated' as const };

    return { outcome: failureOf(error) === 'tooMany' ? 'tooMany' as const : 'payment' as const };
}

export function usePlaceOrder(placedOrder: PlacedStore & { placed: (reference: string, statusUrl: string) => unknown }, ordersUrl: string) {
    const sending = ref(false);

    const place = async (order: unknown) => {
        if (sending.value) return null;
        sending.value = true;
        try {
            const { reference, statusUrl, paymentUrl } = await requestOrder(ordersUrl, order);
            placedOrder.placed(reference, statusUrl);

            return { outcome: 'placed' as const, statusUrl, paymentUrl };
        } catch (error) {
            sending.value = false;

            return refusal(error, placedOrder);
        }
    };

    return {
        sending,
        place,
        reopen: () => {
            sending.value = false;
        },
    };
}
