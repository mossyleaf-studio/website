import { nextTick, ref } from 'vue';

export function useDeletion(toast) {
    const running = ref(0);
    async function run(work, message) {
        running.value += 1;
        await toast.attempt(work, message);
        await nextTick();
        running.value -= 1;
    }
    return { running, run };
}
