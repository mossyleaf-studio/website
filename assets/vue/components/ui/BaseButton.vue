<script setup>
import { Check, Trash2 } from '@lucide/vue';
import { vKeepFocus } from '../../composables/holdFocus.js';
import { ignoreUnavailable } from '../../composables/unavailableClick.js';

defineProps({
    variant: { type: String, default: 'primary' },
    type: { type: String, default: 'button' },
    loading: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    href: { type: String, default: null },
    saved: { type: Boolean, default: undefined },
});
</script>

<template>
    <a v-if="href" :href="href" :class="['button', `button--${variant}`]"><Trash2 v-if="variant === 'delete'" size="1rem" aria-hidden="true" /><slot /></a>
    <button v-else v-keep-focus :type="type" :class="['button', `button--${variant}`, { 'button--loading': loading, 'button--saved': saved }]" :aria-disabled="disabled || loading || undefined" :aria-busy="loading || undefined" @click.capture="ignoreUnavailable($event, disabled || loading)">
        <span class="button__content">
            <span :class="['button__label', { 'button__label--replaced': saved }]"><Trash2 v-if="variant === 'delete'" size="1rem" aria-hidden="true" /><slot /></span>
            <span v-if="saved !== undefined" :class="['button__saved', { 'button__saved--shown': saved }]">
                <Check class="button__tick" size="0.875rem" :stroke-width="3" aria-hidden="true" />
                {{ $t('common.saved') }}
            </span>
        </span>
        <span v-if="loading" class="button__spinner" aria-hidden="true" />
    </button>
</template>

<style scoped>
.button {
    position: relative;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: 2.375rem;
    padding: var(--space-2) var(--space-4);
    border: 0.0625rem solid transparent;
    border-radius: var(--radius);
    cursor: pointer;
    font-weight: 600;
    font-size: var(--font-size-md);
    transition: background var(--transition), border-color var(--transition), color var(--transition), opacity var(--transition), transform var(--duration-160) var(--ease-out);
}

.button[aria-disabled='true'] { cursor: not-allowed; }
.button[aria-disabled='true']:not(.button--saved) { opacity: 0.5; }

.button--primary { background: var(--color-accent); color: var(--color-on-accent); }
.button--primary:hover:not([aria-disabled="true"]) { background: var(--color-accent-strong); }

.button--secondary { background: var(--color-surface); border-color: var(--color-border-strong); color: var(--color-ink); }
.button--secondary:hover:not([aria-disabled="true"]) { border-color: var(--color-ink); }

.button--danger { background: var(--color-surface); border-color: var(--color-danger); color: var(--color-danger); }
.button--danger:hover:not([aria-disabled="true"]) { background: var(--color-danger-soft); }

.button--delete { background: none; color: var(--color-danger); }
.button--delete:hover:not([aria-disabled="true"]) { background: var(--color-danger-soft); }

.button--ghost { min-height: auto; background: none; color: var(--color-muted); padding: var(--space-1) var(--space-2); font-weight: 500; }
.button--ghost:hover:not([aria-disabled="true"]) { color: var(--color-ink); text-decoration: underline; text-underline-offset: 0.1875rem; }


.button--inverse { min-height: auto; background: none; color: color-mix(in oklch, var(--color-surface) 85%, var(--color-ink)); padding: var(--space-1) var(--space-2); font-weight: 500; }
.button--inverse:hover:not([aria-disabled="true"]) { color: var(--color-surface); text-decoration: underline; text-underline-offset: 0.1875rem; }

@media (prefers-reduced-motion: no-preference) {
    .button:active:not([aria-disabled="true"], .button--ghost) { transform: scale(0.97); }
    .button__saved--shown :deep(path) { stroke-dasharray: 23; animation: tick-draw var(--duration-240) var(--ease-out); }
}

.button__content { display: inline-grid; justify-items: center; }
.button__label,
.button__saved { grid-area: 1 / 1; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); }
.button__saved { gap: var(--space-1); visibility: hidden; }
.button__saved--shown { visibility: visible; }
.button__label--replaced { visibility: hidden; }
.button--loading .button__content { opacity: 0; }

.button__spinner {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 0.85rem;
    height: 0.85rem;
    border: 0.125rem solid currentColor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: button-spin 0.7s linear infinite;
}

@keyframes tick-draw { from { stroke-dashoffset: 23; } }
@keyframes button-spin { to { transform: rotate(360deg); } }
</style>
