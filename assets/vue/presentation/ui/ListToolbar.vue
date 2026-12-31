<script setup lang="ts">
const { count } = defineProps<{ count: string }>();
defineSlots<{ default?: () => unknown }>();
</script>

<template>
    <div class="list-toolbar">
        <slot />
        <span class="list-toolbar__count tabular" role="status" data-test="list-count">{{ count }}</span>
    </div>
</template>

<style scoped>
.list-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); min-height: 3.5rem; }
.list-toolbar :deep(input[type="search"]) { flex: 1 1 10rem; min-width: 10rem; max-width: 16rem; }
.list-toolbar__count { margin-left: auto; color: var(--color-muted); font-size: var(--font-size-md); text-align: right; }
</style>
