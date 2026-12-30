import { ref } from 'vue';
import { requestMessage } from '../infrastructure/api/contact.js';
import { serverErrors } from '../domain/contactForm.js';
import { failureOf } from './failureOf.js';

function refusal(error) {
    const fields = error?.status === 422 ? serverErrors(error.violations) : {};
    if (Object.keys(fields).length) return { outcome: 'fields', fields };

    return { outcome: 'failure', failure: error?.status === 404 ? 'closed' : failureOf(error) };
}

export function useSendMessage(endpoint) {
    const sending = ref(false);

    const send = async (message) => {
        if (sending.value) return null;
        sending.value = true;
        try {
            await requestMessage(endpoint, message);

            return { outcome: 'sent' };
        } catch (error) {
            return refusal(error);
        } finally {
            sending.value = false;
        }
    };

    return { sending, send };
}
