import { onUnmounted, ref } from 'vue';

export const SAVED_SHOWN_MS = 1500;

export function useSavedTick() {
    const ticked = ref(null);
    let timer;

    function untick() {
        clearTimeout(timer);
        ticked.value = null;
    }

    function tick(what = true) {
        untick();
        ticked.value = what;
        timer = setTimeout(untick, SAVED_SHOWN_MS);
    }

    onUnmounted(untick);

    return { ticked, tick, untick };
}
