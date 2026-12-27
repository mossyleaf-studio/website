<script setup>
import { SwitchRoot, SwitchThumb } from 'reka-ui';

defineProps({
    label: { type: String, required: true },
    disabled: { type: Boolean, default: false },
});

const model = defineModel({ type: Boolean, required: true });
</script>

<template>
    <SwitchRoot v-model="model" class="base-switch" :aria-label="label" :disabled="disabled">
        <SwitchThumb class="base-switch__thumb" />
    </SwitchRoot>
</template>

<style scoped>
.base-switch {
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    width: 2.25rem;
    height: 1.25rem;
    padding: 0.125rem;
    border: none;
    border-radius: var(--radius-pill);
    background: var(--color-border-strong);
    cursor: pointer;
    transition: background var(--transition);
}

.base-switch[data-state="checked"] { background: var(--color-accent); }
.base-switch:disabled { opacity: 0.4; cursor: not-allowed; }

.base-switch__thumb {
    display: block;
    width: 1rem;
    height: 1rem;
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: var(--shadow-knob);
    transition: transform var(--transition);
}

.base-switch__thumb[data-state="checked"] { transform: translateX(1rem); }
</style>
