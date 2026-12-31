import { ref } from 'vue';
import { requestMessage } from '../infrastructure/api/contact.ts';
import { serverErrors } from '../domain/contactForm.ts';
import { failureOf } from './failureOf.ts';
import type { ApiError } from '../domain/apiError.ts';

function refusal(error: unknown) {
    const api = error as Partial<ApiError> | null;
    const fields = api?.status === 422 ? serverErrors(api.violations as ApiError['violations']) : {};
    if (Object.keys(fields).length) return { outcome: 'fields' as const, fields };

    return { outcome: 'failure' as const, failure: api?.status === 404 ? 'closed' : failureOf(error) };
}

export function useSendMessage(endpoint: string) {
    const sending = ref(false);

    const send = async (message: unknown) => {
        if (sending.value) return null;
        sending.value = true;
        try {
            await requestMessage(endpoint, message);

            return { outcome: 'sent' as const };
        } catch (error) {
            return refusal(error);
        } finally {
            sending.value = false;
        }
    };

    return { sending, send };
}
