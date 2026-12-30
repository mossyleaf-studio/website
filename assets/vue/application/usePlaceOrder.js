import { ref } from 'vue';
import { requestOrder } from '../infrastructure/api/checkout.js';
import { serverErrors } from '../domain/checkoutValidation.js';
import { failureOf } from './failureOf.js';

function refusal(error, placedOrder) {
    const fields = error?.status === 422 ? serverErrors(error.violations) : {};
    if (Object.keys(fields).length) return { outcome: 'fields', fields };
    if (error?.code === 'sales.empty_cart') return { outcome: 'empty' };
    if (error?.code === 'sales.order_awaiting_payment') return { outcome: 'waiting', statusUrl: placedOrder.placedUrl() };
    if (error?.status === 409 || error?.status === 422) return { outcome: 'outdated' };

    return { outcome: failureOf(error) === 'tooMany' ? 'tooMany' : 'payment' };
}

export function usePlaceOrder(placedOrder, ordersUrl) {
    const sending = ref(false);

    const place = async (order) => {
        if (sending.value) return null;
        sending.value = true;
        try {
            const { reference, statusUrl, paymentUrl } = await requestOrder(ordersUrl, order);
            placedOrder.placed(reference, statusUrl);

            return { outcome: 'placed', statusUrl, paymentUrl };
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
