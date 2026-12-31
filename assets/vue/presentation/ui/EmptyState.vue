<script setup lang="ts">
import type { Component } from 'vue';

withDefaults(defineProps<{ icon: Component; title: string; hint?: string | null | undefined }>(), { hint: null });
defineSlots<{ default?: () => unknown }>();
</script>

<template>
    <div class="empty-state">
        <span class="empty-state__badge" aria-hidden="true"><component :is="icon" size="1.25rem" /></span>
        <p class="empty-state__title">{{ title }}</p>
        <p v-if="hint" class="empty-state__hint">{{ hint }}</p>
        <slot />
    </div>
</template>

<style scoped>
.empty-state { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); padding: var(--space-5) var(--space-4); color: var(--color-muted); font-size: var(--font-size-md); text-align: center; overflow-wrap: anywhere; }
.empty-state__badge { display: inline-flex; margin-bottom: var(--space-1); }
.empty-state__title { font-weight: 500; }
</style>
