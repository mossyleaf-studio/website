import { onUnmounted, ref } from 'vue';

export const SAVED_SHOWN_MS = 1500;

export function useSavedTick() {
    const ticked = ref<unknown>(null);
    let timer: ReturnType<typeof setTimeout> | undefined;

    function untick() {
        clearTimeout(timer);
        ticked.value = null;
    }

    function tick(what: unknown = true) {
        untick();
        ticked.value = what;
        timer = setTimeout(untick, SAVED_SHOWN_MS);
    }

    onUnmounted(untick);

    return { ticked, tick, untick };
}
