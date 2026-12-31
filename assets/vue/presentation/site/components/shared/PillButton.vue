<script setup lang="ts">
withDefaults(defineProps<{ href?: string | null; tone?: string }>(), { href: null, tone: 'meadow' });
</script>

<template>
    <a v-if="href" :class="['pill', `pill--${tone}`]" :href="href">
        <slot />
    </a>
    <button v-else :class="['pill', `pill--${tone}`]" type="button">
        <slot />
    </button>
</template>

<style scoped>
.pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    max-width: 100%;
    min-height: var(--control-height);
    padding: var(--space-2) var(--space-5);
    font-family: var(--font-ui);
    font-size: var(--font-size);
    font-weight: 400;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: anywhere;
    color: var(--color-ink);
    text-decoration: none;
    border: 0.0625rem solid var(--color-ink);
    border-radius: var(--radius-pill);
    cursor: pointer;
    transition: background-color var(--transition);
}

.pill--meadow {
    background: var(--color-meadow);
}

.pill--meadow:hover {
    background: var(--color-hover-meadow);
}

.pill--paper,
.pill--sold-out {
    background: var(--color-paper);
}

.pill--paper:hover,
.pill--sold-out:hover {
    background: var(--color-hover-paper);
}

.pill--sold-out {
    border-style: dashed;
}

.pill:is([aria-current]:not([aria-current='false']), [aria-pressed='true']) {
    background: var(--color-meadow);
}

.pill:disabled {
    background: transparent;
    border-style: dashed;
    cursor: not-allowed;
}

@media (forced-colors: active) {
    .pill:is([aria-current]:not([aria-current='false']), [aria-pressed='true']) {
        text-decoration: underline;
    }
}
</style>
