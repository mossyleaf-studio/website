<script setup lang="ts">
withDefaults(defineProps<{ tone?: string }>(), { tone: 'leaf' });
</script>

<template>
    <span :class="['tape-label', `tape-label--${tone}`]" data-label><slot /></span>
</template>

<style scoped>
.tape-label {
    display: inline-block;
    padding: var(--space-1) var(--space-4);
    font-family: var(--font-ui);
    font-size: var(--font-size);
    font-weight: 400;
    line-height: 1.5;
    color: var(--color-ink);
    white-space: nowrap;
    rotate: -2deg;
    clip-path: polygon(0 0, 100% 0, calc(100% - max(3%, 0.25rem)) 25%, 100% 50%, calc(100% - max(3%, 0.25rem)) 75%, 100% 100%, 0 100%, max(3%, 0.25rem) 75%, 0 50%, max(3%, 0.25rem) 25%);
    box-shadow: inset 0 -0.0625rem 0 color-mix(in oklch, var(--color-ink) 15%, transparent);
}

.tape-label--leaf {
    background: var(--color-tape-label);
}

.tape-label--blossom {
    padding: 0.375rem 1.25rem;
    rotate: -4deg;
    color: var(--color-paper);
    background: var(--color-tape-blossom);
}

.tape-label--star {
    background: var(--color-wash-star);
}
</style>
