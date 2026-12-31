import { nextTick } from 'vue';
import type { Ref } from 'vue';

export async function focusAfterRetry(button: Ref<{ $el: HTMLElement } | null | undefined>, heading: Ref<HTMLElement | null | undefined>) {
    await nextTick();
    if (document.activeElement && document.activeElement !== document.body) return;
    (button.value?.$el ?? heading.value)?.focus({ preventScroll: true });
}
