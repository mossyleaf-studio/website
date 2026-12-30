import { nextTick } from 'vue';

export async function focusAfterRetry(button, heading) {
    await nextTick();
    if (document.activeElement && document.activeElement !== document.body) return;
    (button.value?.$el ?? heading.value)?.focus({ preventScroll: true });
}
