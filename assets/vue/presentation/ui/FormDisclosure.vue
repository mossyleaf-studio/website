<script setup lang="ts">
import { ChevronRight } from '@lucide/vue';
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui';

withDefaults(defineProps<{ title: string; summary?: string | null | undefined }>(), { summary: null });
const open = defineModel<boolean>('open', { default: false });
defineSlots<{ default?: () => unknown }>();
</script>

<template>
    <CollapsibleRoot v-model:open="open" class="form-disclosure">
        <CollapsibleTrigger class="form-disclosure__trigger">
            <ChevronRight class="form-disclosure__chevron" size="1rem" aria-hidden="true" />
            <span class="form-disclosure__title">{{ title }}</span>
            <span v-if="summary" class="form-disclosure__summary">{{ summary }}</span>
        </CollapsibleTrigger>
        <CollapsibleContent class="form-disclosure__content">
            <div class="form-disclosure__fields"><slot /></div>
        </CollapsibleContent>
    </CollapsibleRoot>
</template>

<style scoped>
.form-disclosure__trigger {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-1) 0;
    border: none;
    background: none;
    color: var(--color-ink);
    font: inherit;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
}

.form-disclosure__trigger:focus-visible { border-radius: var(--radius); outline-offset: -0.125rem; }
.form-disclosure__chevron { align-self: center; flex-shrink: 0; color: var(--color-muted); transition: transform var(--transition); }
.form-disclosure__trigger[data-state="open"] .form-disclosure__chevron { transform: rotate(90deg); }
.form-disclosure__title,
.form-disclosure__summary { min-width: 0; overflow-wrap: anywhere; }
.form-disclosure__summary { color: var(--color-muted); font-weight: 400; }
.form-disclosure__fields { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-3) 0 var(--space-1) var(--space-5); }

.form-disclosure__content { overflow: hidden; }
.form-disclosure__content[data-state="open"] { animation: form-disclosure-open var(--transition); }
.form-disclosure__content[data-state="closed"] { animation: form-disclosure-close var(--transition); }

@keyframes form-disclosure-open { from { height: 0; } to { height: var(--reka-collapsible-content-height); } }
@keyframes form-disclosure-close { from { height: var(--reka-collapsible-content-height); } to { height: 0; } }

@media (prefers-reduced-motion: reduce) {
    .form-disclosure__chevron { transition: none; }
    .form-disclosure__content[data-state] { animation: none; }
}
</style>
