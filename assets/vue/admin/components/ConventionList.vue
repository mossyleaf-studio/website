<script setup>
import { EyeOff, Pencil, Trash2 } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../components/ui/BaseButton.vue';
import BaseCard from '../../components/ui/BaseCard.vue';
import BaseSwitch from '../../components/ui/BaseSwitch.vue';
import DataTable from '../../components/ui/DataTable.vue';
import RowActions from '../../components/ui/RowActions.vue';
import StatusBadge from '../../components/ui/StatusBadge.vue';
import { useRowMotion } from '../../composables/useRowMotion.js';
import { dateFormat } from '../../i18n/locale.js';
import SelectCheck from './SelectCheck.vue';

const props = defineProps({
    group: { type: String, required: true },
    items: { type: Array, required: true },
    pager: { type: Object, required: true },
    selection: { type: Object, required: true },
    deleting: { type: Boolean, default: false },
    failed: { type: Boolean, default: false },
    root: { type: Object, default: null },
});
const emit = defineEmits(['edit', 'toggle', 'remove', 'retry']);

const { t } = useI18n();
const day = (value) => new Date(`${value}T00:00:00`);
const days = (convention) => dateFormat({ dateStyle: 'medium' }).formatRange(day(convention.startsOn), day(convention.endsOn));
const shown = useRowMotion({
    rows: () => props.pager.pageItems.value,
    view: () => `${props.pager.page.value}/${props.pager.pageSize.value}`,
    bulk: () => props.selection.locked.value || props.deleting,
    root: () => props.root,
    movers: `[data-test="conventions-${props.group}"] tbody tr`,
});

const menuOf = (convention) => [{
    label: t('admin.links.delete'),
    title: t('admin.conventions.delete', { name: convention.name }),
    icon: Trash2,
    destructive: true,
    disabled: props.selection.locked.value,
    message: t('admin.conventions.deleteMessage', { name: convention.name }),
    run: () => emit('remove', convention),
}];
</script>

<template>
    <BaseCard v-if="shown.length" :title="t(`admin.conventions.${group}`)" :data-test="`conventions-${group}`">
        <DataTable :items="items" :pager="pager" :error="failed && !items.length" :disabled="selection.locked.value" fit @retry="emit('retry')">
            <template #head>
                <tr role="row">
                    <th role="columnheader" class="convention-list__tight"><SelectCheck :model-value="selection.head(pager.pageItems.value)" :label="t(`admin.conventions.bulk.all.${group}`)" :disabled="selection.locked.value" data-test="select-all" @update:model-value="(checked) => selection.setAll(checked, pager.pageItems.value)" /></th>
                    <th role="columnheader">{{ t('admin.conventions.columns.convention') }}</th>
                    <th role="columnheader" class="convention-list__tight">{{ t('admin.conventions.columns.shown') }}</th>
                    <th role="columnheader" class="convention-list__tight"><span class="visually-hidden">{{ t('admin.conventions.columns.actions') }}</span></th>
                </tr>
            </template>
            <tr v-for="{ item: convention, leaving } in shown" :key="convention.id" role="row" :class="['convention-list__item', { 'convention-list__item--past': group === 'past', 'data-table__row--selected': selection.has(convention.id), 'data-table__row--leaving': leaving }]" :inert="leaving" data-test="convention-row">
                <td role="cell"><SelectCheck :model-value="selection.has(convention.id)" :label="t('admin.conventions.bulk.select', { name: convention.name })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(convention.id, checked)" /></td>
                <td role="cell" class="data-table__cell--wrap convention-list__text">
                    <p class="convention-list__name">{{ convention.name }}</p>
                    <p class="convention-list__meta">{{ convention.place }} · {{ days(convention) }}</p>
                    <p v-if="convention.sourced || !convention.shown" class="convention-list__badges">
                        <StatusBadge v-if="!convention.shown" tone="warning" :icon="EyeOff" data-test="convention-hidden">{{ t('admin.conventions.hidden') }}</StatusBadge>
                        <StatusBadge v-if="convention.sourced" data-test="convention-sourced">{{ t('admin.conventions.sourced') }}</StatusBadge>
                    </p>
                </td>
                <td role="cell"><BaseSwitch :model-value="convention.shown" :label="t('admin.conventions.show', { name: convention.name })" :disabled="selection.locked.value" data-test="convention-shown" @update:model-value="(value) => emit('toggle', convention, value)" /></td>
                <td role="cell">
                    <div class="convention-list__actions">
                        <BaseButton variant="secondary" :aria-label="t('admin.conventions.edit', { name: convention.name })" :disabled="selection.locked.value" @click="emit('edit', convention)"><Pencil size="0.95rem" aria-hidden="true" />{{ t('admin.links.edit') }}</BaseButton>
                        <RowActions :name="convention.name" :items="menuOf(convention)" />
                    </div>
                </td>
            </tr>
        </DataTable>
    </BaseCard>
</template>

<style scoped>
.convention-list__tight { width: 1%; }
.convention-list__text { padding-block: var(--space-2); }
.convention-list__item--past .convention-list__name { color: var(--color-muted); }
.convention-list__name { color: var(--color-ink); font-weight: 600; }
.convention-list__meta { color: var(--color-muted); }
.convention-list__badges { display: flex; flex-wrap: wrap; gap: var(--space-1); }
.convention-list__actions { display: flex; justify-content: flex-end; align-items: center; gap: var(--space-1); }

@media (max-width: 40rem) {
    :deep(table), :deep(thead), :deep(tbody) { display: block; }
    :deep(.data-table tr) { display: flex; flex-wrap: wrap; align-items: center; border-bottom: 0.0625rem solid var(--color-border); }
    :deep(.data-table th), :deep(.data-table td) { position: static; width: auto; height: auto; border-bottom: 0; }
    :deep(.data-table thead th:not(:first-child)) { display: none; }
    .convention-list__text { flex: 1 1 60%; min-width: 0; }
    .convention-list__item td:last-child { margin-left: auto; }
}
</style>
