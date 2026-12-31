import { reactive } from 'vue';
import { describeError } from './describeError.ts';

type Kind = 'success' | 'error' | 'info';
interface Toast { id: number; type: Kind; message: string; duration: number }

const state = reactive<{ toasts: Toast[] }>({ toasts: [] });
let nextId = 1;

const DURATION: Record<Kind, number> = { success: 3500, error: 7000, info: 4000 };

function push(type: Kind, message: string) {
    state.toasts.push({ id: nextId++, type, message, duration: DURATION[type] });
}

function dismiss(id: number) {
    const index = state.toasts.findIndex((toast) => toast.id === id);
    if (index !== -1) {
        state.toasts.splice(index, 1);
    }
}

export function resetToastsForTests() {
    state.toasts.splice(0);
}

async function attempt(action: () => unknown, successMessage: string | null = null) {
    try {
        await action();
        if (successMessage) push('success', successMessage);
        return true;
    } catch (error) {
        push('error', describeError(error));
        return false;
    }
}

export function useToast() {
    return {
        toasts: state.toasts,
        success: (message: string) => push('success', message),
        error: (message: string) => push('error', message),
        info: (message: string) => push('info', message),
        attempt,
        dismiss,
    };
}
