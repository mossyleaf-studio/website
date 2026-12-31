import { nextTick, ref } from 'vue';
import type { useToast } from './useToast.ts';

export function useDeletion(toast: Pick<ReturnType<typeof useToast>, 'attempt'>) {
    const running = ref(0);
    async function run(work: () => unknown, message?: string) {
        running.value += 1;
        await toast.attempt(work, message);
        await nextTick();
        running.value -= 1;
    }
    return { running, run };
}
