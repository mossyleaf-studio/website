<script setup lang="ts">
import PageHelp from './PageHelp.vue';

withDefaults(defineProps<{
    title: string;
    subtitle?: string | null | undefined;
    help?: string | null | undefined;
    tone?: string | null | undefined;
    wrapping?: boolean | undefined;
}>(), { subtitle: null, help: null, tone: null, wrapping: false });
const slots = defineSlots<{ default?: () => unknown; back?: () => unknown; badges?: () => unknown }>();
</script>

<template>
    <header :class="['page-header', { 'page-header--wrapping': wrapping }]" :style="tone ? { '--tone': tone } : undefined">
        <div v-if="slots.back" class="page-header__back"><slot name="back" /></div>
        <div class="page-header__heading">
            <h1 :class="['page-header__title', { 'page-header__title--toned': tone }]">{{ title }}</h1>
            <slot name="badges" />
        </div>
        <div v-if="slots.default" class="page-header__actions"><slot /></div>
        <div v-if="subtitle" class="page-header__subtitle">
            <PageHelp v-if="help" :summary="subtitle">{{ help }}</PageHelp>
            <p v-else>{{ subtitle }}</p>
        </div>
    </header>
</template>

<style scoped>
.page-header {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
        "back back"
        "heading actions"
        "subtitle subtitle";
    align-items: center;
    gap: var(--space-1) var(--space-4);
    padding-bottom: var(--space-4);
    border-bottom: 0.0625rem solid var(--color-border);
}

.page-header__back { grid-area: back; margin-bottom: var(--space-1); font-size: var(--font-size-md); }
.page-header__back :deep(a) { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-muted); text-decoration: none; }
.page-header__back :deep(a:hover) { color: var(--color-ink); }
.page-header__heading { grid-area: heading; display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); min-width: 0; }
.page-header__title { min-width: 0; overflow-wrap: anywhere; }
.page-header__title--toned { color: var(--tone); }
.page-header__subtitle { grid-area: subtitle; color: var(--color-muted); }
.page-header__actions { grid-area: actions; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--space-2); }
.page-header__actions :deep(.button--delete) { margin-right: var(--space-4); }

.page-header--wrapping { display: flex; flex-wrap: wrap; }
.page-header--wrapping > * { flex: 0 0 100%; }
.page-header--wrapping > .page-header__heading { flex: 1 1 auto; max-width: 100%; }
.page-header--wrapping > .page-header__actions { flex: 0 1 auto; justify-content: flex-start; }
.page-header--wrapping > .page-header__actions :deep(.button--delete) { margin-right: var(--space-2); }

@media (max-width: 40rem) {
    .page-header--wrapping > .page-header__actions :deep(.button--delete) { margin-right: 0; }
}

@media (max-width: 53.75rem) {
    .page-header {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas:
            "back"
            "heading"
            "subtitle"
            "actions";
    }

    .page-header__actions { justify-content: flex-start; margin-top: var(--space-2); }
    .page-header--wrapping > .page-header__actions { order: 1; }
}
</style>
