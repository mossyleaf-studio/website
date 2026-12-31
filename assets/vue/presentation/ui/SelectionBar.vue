<script setup lang="ts">
import { X } from '@lucide/vue';
import { onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import IconButton from './IconButton.vue';

withDefaults(defineProps<{ count: number; summary: string; busy?: boolean | undefined }>(), { busy: false });
const emit = defineEmits<{ clear: []; leave: [bar: Element] }>();
defineSlots<{ default?: () => unknown }>();
const { t } = useI18n();
const root = useTemplateRef<HTMLElement>('root');
const room = ref(0);
const page = document.documentElement;
let observer: ResizeObserver | null = null;
defineExpose({ root });

watch(root, (bar) => {
    observer?.disconnect();
    if (!bar || typeof ResizeObserver === 'undefined') return;
    observer = new ResizeObserver(() => {
        if (!bar.offsetHeight) return;
        page.style.setProperty('--selection-bar-size', `${bar.offsetHeight}px`);
        room.value = Math.max(room.value, bar.offsetHeight);
    });
    observer.observe(bar);
}, { flush: 'post' });

onBeforeUnmount(() => {
    observer?.disconnect();
    page.style.removeProperty('--selection-bar-size');
});
</script>

<template>
    <Transition name="selection-bar" @before-leave="(bar) => emit('leave', bar)">
        <div v-if="count > 0 || busy" ref="root" class="selection-bar" role="region" :aria-label="t('admin.selection.label')" :aria-busy="busy || undefined" data-test="selection-bar" @keydown.esc="emit('clear')">
            <span class="selection-bar__count" aria-hidden="true" data-test="selection-count">{{ summary }}</span>
            <div class="selection-bar__actions">
                <slot />
            </div>
            <IconButton class="selection-bar__clear" :icon="X" :label="t('admin.selection.clear')" :disabled="busy" data-test="selection-clear" @click="emit('clear')" />
        </div>
    </Transition>
    <span class="visually-hidden" role="status">{{ count > 0 || busy ? summary : '' }}</span>
    <div v-if="room" class="selection-room" :style="{ height: `calc(${room}px + var(--space-4) + env(safe-area-inset-bottom))` }" />
</template>

<style scoped>
.selection-bar {
    position: fixed;
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom));
    left: calc(var(--sidebar-width) + var(--space-4));
    right: var(--space-4);
    z-index: 5;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
    width: fit-content;
    min-height: var(--selection-bar-height);
    margin: 0 auto;
    padding: var(--space-2) var(--space-2) var(--space-2) var(--space-4);
    background: var(--color-ink);
    color: var(--color-surface);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
}

.selection-bar__count { font-weight: 600; }

.selection-bar__actions { display: flex; flex-wrap: wrap; gap: var(--space-2); min-width: 0; }

.selection-bar :deep(.selection-bar__clear) { margin-left: auto; color: var(--color-surface); }
.selection-bar :deep(.selection-bar__clear:hover:not([aria-disabled="true"])) { color: var(--color-ink); }

@media (max-width: 53.75rem) {
    .selection-bar { left: var(--space-4); }
}

@media (max-width: 40rem) {
    .selection-bar { width: auto; }
}

.selection-bar-enter-active { animation: rise-in var(--transition); }
.selection-bar-leave-active { transition: opacity var(--duration-140) var(--ease-out), transform var(--duration-140) var(--ease-out); pointer-events: none; }
.selection-bar-leave-to { opacity: 0; transform: translateY(0.5rem) scale(0.98); }

@media (prefers-reduced-motion: reduce) {
    .selection-bar-enter-active,
    .selection-bar-leave-active { animation: none; transition: none; }
}
</style>
