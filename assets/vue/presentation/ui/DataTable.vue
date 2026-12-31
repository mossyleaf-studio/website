<script setup lang="ts" generic="Item">
import { onBeforeUnmount, onMounted, onUpdated, ref, toRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from './BaseButton.vue';
import TablePagination from './TablePagination.vue';
import { PAGE_SIZES, usePagination } from '../composables/usePagination.ts';

const props = withDefaults(defineProps<{
    items: Item[];
    pager?: ReturnType<typeof usePagination<Item>> | null;
    error?: boolean | undefined;
    fit?: boolean | undefined;
    disabled?: boolean | undefined;
    pagerTest?: string | undefined;
}>(), { pager: null, error: false, fit: false, disabled: false, pagerTest: undefined });
const emit = defineEmits<{ retry: [] }>();
defineSlots<{ head?: () => unknown; default?: (props: { rows: Item[] }) => unknown }>();

const pagination = props.pager ?? usePagination(toRef(() => props.items));
const { page, pageSize, total, from, to } = pagination;
const { t } = useI18n();
const scroller = ref<HTMLElement | null>(null);
const wide = ref(false);
const unreachable = ref(false);

function measure() {
    const element = scroller.value;
    if (!element) return;
    wide.value = element.scrollWidth > element.clientWidth;
    unreachable.value = wide.value && !element.querySelector('a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])');
    element.style.setProperty('--data-table-pinned', `${element.querySelector<HTMLElement>('.data-table__cell--pin')?.offsetWidth ?? 0}px`);
}

const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
watch(scroller, (element) => {
    observer?.disconnect();
    if (element) [element, element.firstElementChild].forEach((node) => { if (node) observer?.observe(node); });
}, { flush: 'post' });
onMounted(measure);
onUpdated(measure);
onBeforeUnmount(() => observer?.disconnect());

function reveal({ target }: Event) {
    if (wide.value && target instanceof Element && target.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
</script>

<template>
    <div :class="['data-table', { 'data-table--fit': fit }]">
        <div v-if="error" class="data-table__failure" role="alert">
            <p>{{ t('common.error') }}</p>
            <BaseButton variant="secondary" @click="emit('retry')">{{ t('admin.retry') }}</BaseButton>
        </div>
        <div v-else ref="scroller" :class="['data-table__scroll', { 'data-table__scroll--wide': wide }]" v-bind="unreachable ? { tabindex: 0, role: 'group', 'aria-label': t('ui.table.scrollable') } : {}" @focusin="reveal">
            <table class="data-table__table" :role="fit ? 'table' : undefined">
                <thead class="data-table__head" :role="fit ? 'rowgroup' : undefined"><slot name="head" /></thead>
                <tbody class="data-table__body" :role="fit ? 'rowgroup' : undefined"><slot :rows="pagination.pageItems.value" /></tbody>
            </table>
        </div>
        <TablePagination
            v-if="!error && total > PAGE_SIZES[0]"
            v-model:page-size="pageSize"
            :page="page"
            :from="from"
            :to="to"
            :total="total"
            :disabled="disabled"
            :data-test="pagerTest"
            @go="pagination.goTo"
        />
    </div>
</template>

<style scoped>
.data-table { min-width: 0; }
.data-table__failure { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); padding: var(--space-5) var(--space-4); }
.data-table__scroll { position: relative; margin-inline: calc(-1 * var(--space-5)); }
.data-table__scroll--wide { overflow-x: auto; scrollbar-width: thin; scrollbar-color: var(--color-border-strong) transparent; scroll-padding-left: var(--data-table-pinned); }
.data-table__scroll--wide:has([data-sliding]) { overflow-y: clip; }
.data-table__table { width: 100%; min-width: 38rem; border-collapse: separate; border-spacing: 0; font-size: var(--font-size-md); }

.data-table :deep(th),
.data-table :deep(td) { height: 3rem; padding: 0 var(--space-2); border-bottom: 0.0625rem solid var(--color-border); text-align: left; vertical-align: middle; white-space: nowrap; }

.data-table :deep(th) { position: sticky; top: var(--publish-bar-height); z-index: 2; height: 2.5rem; border-bottom-color: var(--color-border-strong); background: var(--color-surface); color: var(--color-muted); font-size: var(--font-size-sm); font-weight: 500; }
.data-table__scroll--wide :deep(th) { top: 0; }

.data-table :deep(tbody tr) { background: var(--color-surface); transition: background var(--transition); }
.data-table :deep(tbody tr:hover) { background: var(--color-hover); }
.data-table :deep(tbody tr.data-table__row--selected) { background: var(--color-accent-soft); }

.data-table :deep(.data-table__cell--number) { text-align: right; font-variant-numeric: tabular-nums; }
.data-table :deep(.data-table__cell--truncate) { max-width: 0; overflow: hidden; text-overflow: ellipsis; }

.data-table__scroll--wide :deep(.data-table__cell--pin) { position: sticky; left: 0; z-index: 1; background: inherit; box-shadow: inset -0.0625rem 0 0 var(--color-border); }
.data-table__scroll--wide :deep(th.data-table__cell--pin) { z-index: 3; background: var(--color-surface); }
.data-table__scroll--wide :deep(.data-table__cell--pin *) { scroll-margin-left: calc(-1 * var(--data-table-pinned)); }

@media (max-width: 87.5rem) {
    .data-table :deep(th),
    .data-table :deep(td) { padding-inline: var(--space-1); }
    .data-table :deep(tr > :first-child) { padding-inline-start: var(--space-2); }
    .data-table :deep(tr > :last-child) { padding-inline-end: var(--space-2); }
}

.data-table--fit .data-table__table { min-width: 0; }
.data-table--fit :deep(tr > :first-child) { padding-inline-start: var(--space-5); }
.data-table--fit :deep(tr > :last-child) { padding-inline-end: var(--space-5); }
.data-table :deep(.data-table__cell--wrap) { overflow-wrap: anywhere; white-space: normal; }

@media (prefers-reduced-motion: no-preference) {
    .data-table :deep(tbody tr[data-sliding]) { transition: translate var(--duration-240) var(--ease-in-out), background var(--transition); }
    .data-table :deep(.data-table__row--leaving) { animation: data-table-leave var(--duration-120) var(--ease-out) forwards; }
}

@keyframes data-table-leave { to { opacity: 0; } }
</style>
