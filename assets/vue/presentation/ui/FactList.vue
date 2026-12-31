<script setup lang="ts">
defineSlots<{ default?: () => unknown }>();
</script>

<template>
    <dl class="fact-list"><slot /></dl>
</template>

<style scoped>
.fact-list { display: flex; flex-direction: column; gap: var(--space-2); margin: 0; font-size: var(--font-size-md); }
.fact-list :deep(div) { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; column-gap: var(--space-3); }
.fact-list :deep(dt) { min-width: 0; overflow-wrap: anywhere; color: var(--color-muted); }
.fact-list :deep(dd) { min-width: 0; margin: 0; overflow-wrap: anywhere; }
</style>
