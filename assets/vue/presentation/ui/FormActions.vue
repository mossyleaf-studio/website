<script setup lang="ts">
defineSlots<{ default?: () => unknown }>();
</script>

<template>
    <footer class="form-actions"><slot /></footer>
</template>

<style scoped>
.form-actions {
    position: sticky;
    bottom: calc(-1 * var(--space-4));
    display: flex;
    flex: none;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    margin: auto calc(-1 * var(--space-5)) calc(-1 * var(--space-4));
    padding: var(--space-3) var(--space-5);
    border-top: 0.0625rem solid var(--color-border);
    background: var(--color-surface);
}
</style>
