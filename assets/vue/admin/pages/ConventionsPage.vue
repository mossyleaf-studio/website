<script setup>
import { CalendarDays, Pencil, Plus, Trash2, EyeOff } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../components/ui/BaseButton.vue';
import BaseCard from '../../components/ui/BaseCard.vue';
import BaseSwitch from '../../components/ui/BaseSwitch.vue';
import ConfirmButton from '../../components/ui/ConfirmButton.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import IconButton from '../../components/ui/IconButton.vue';
import PageHeader from '../../components/ui/PageHeader.vue';
import StatusBadge from '../../components/ui/StatusBadge.vue';
import { useToast } from '../../composables/useToast.js';
import { dateFormat } from '../../i18n/locale.js';
import BulkBar from '../components/BulkBar.vue';
import ConventionEditor from '../components/ConventionEditor.vue';
import SelectCheck from '../components/SelectCheck.vue';
import { splitConventions } from '../conventions.js';
import { useSelection } from '../useSelection.js';
import { useConventions } from '../useShop.js';

const { t } = useI18n();
const toast = useToast();
const { conventions, load, remove, show, hide } = useConventions();
load();

const groups = computed(() => splitConventions(conventions.value));
const editing = ref(null);
const editorOpen = ref(false);

function openEditor(convention = null) {
    editing.value = convention;
    editorOpen.value = true;
}

const day = (value) => new Date(`${value}T00:00:00`);

function days(convention) {
    return dateFormat({ dateStyle: 'medium' }).formatRange(day(convention.startsOn), day(convention.endsOn));
}

const selection = useSelection(conventions);

const actions = [{
    key: 'delete',
    tone: 'danger',
    label: (count) => t('admin.conventions.bulk.delete', { count }, count),
    perform: (convention) => remove(convention.id),
    confirm: (count) => t('admin.conventions.bulk.deleteMessage', { count }, count),
    done: 'admin.conventions.bulk.deleted',
}];

function toggle(convention, shown) {
    toast.attempt(() => (shown ? show(convention.id) : hide(convention.id)));
}

function confirmRemove(convention) {
    toast.attempt(async () => {
        await remove(convention.id);
        await load();
    }, t('admin.conventions.deleted'));
}
</script>

<template>
    <div class="conventions-page">
        <PageHeader :title="t('admin.conventions.title')" :subtitle="t('admin.conventions.summary')" :help="t('admin.conventions.subtitle')">
            <BaseButton data-test="convention-add" @click="openEditor()"><Plus size="1rem" aria-hidden="true" />{{ t('admin.conventions.add') }}</BaseButton>
        </PageHeader>

        <EmptyState v-if="!conventions.length" :icon="CalendarDays" :title="t('admin.conventions.empty')" :hint="t('admin.conventions.emptyHint')" />

        <template v-for="group in ['upcoming', 'past']" :key="group">
            <BaseCard v-if="groups[group].length" :title="t(`admin.conventions.${group}`)" :data-test="`conventions-${group}`">
                <div class="conventions-page__head">
                    <SelectCheck :model-value="selection.head(groups[group])" :label="t(`admin.conventions.bulk.all.${group}`)" :disabled="selection.locked.value" data-test="select-all" @update:model-value="(checked) => selection.setAll(checked, groups[group])">{{ t('admin.selection.all') }}</SelectCheck>
                </div>
                <ul class="conventions-page__list">
                    <li v-for="convention in groups[group]" :key="convention.id" :class="['conventions-page__item', { 'conventions-page__item--past': group === 'past', 'conventions-page__item--selected': selection.has(convention.id) }]" data-test="convention-row">
                        <SelectCheck :model-value="selection.has(convention.id)" :label="t('admin.conventions.bulk.select', { name: convention.name })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(convention.id, checked)" />
                        <div class="conventions-page__text">
                            <p class="conventions-page__name">{{ convention.name }}</p>
                            <p class="conventions-page__meta">{{ convention.place }} · {{ days(convention) }}</p>
                            <p v-if="convention.sourced || !convention.shown" class="conventions-page__badges">
                                <StatusBadge v-if="!convention.shown" tone="warning" :icon="EyeOff" data-test="convention-hidden">{{ t('admin.conventions.hidden') }}</StatusBadge>
                                <StatusBadge v-if="convention.sourced" data-test="convention-sourced">{{ t('admin.conventions.sourced') }}</StatusBadge>
                            </p>
                        </div>
                        <div class="conventions-page__actions">
                            <BaseSwitch :model-value="convention.shown" :label="t('admin.conventions.show', { name: convention.name })" :disabled="selection.locked.value" data-test="convention-shown" @update:model-value="(shown) => toggle(convention, shown)" />
                            <IconButton :icon="Pencil" :label="t('admin.conventions.edit', { name: convention.name })" :disabled="selection.locked.value" @click="openEditor(convention)" />
                            <ConfirmButton destructive :icon="Trash2" :label="t('admin.conventions.delete', { name: convention.name })" :disabled="selection.locked.value" :message="t('admin.conventions.deleteMessage', { name: convention.name })" @confirm="confirmRemove(convention)" />
                        </div>
                    </li>
                </ul>
            </BaseCard>
        </template>

        <BulkBar :selection="selection" :actions="actions" noun="admin.conventions.bulk.count" />

        <ConventionEditor v-model:open="editorOpen" :convention="editing" />
    </div>
</template>

<style scoped>
.conventions-page { display: flex; flex-direction: column; gap: var(--space-5); }
.conventions-page__list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; border-top: 0.0625rem solid var(--color-border); }

.conventions-page__item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-2);
    border-bottom: 0.0625rem solid var(--color-border);
    transition: background var(--transition);
}

.conventions-page__item:hover { background: var(--color-hover); }
.conventions-page__item--selected,
.conventions-page__item--selected:hover { background: var(--color-accent-soft); }
.conventions-page__head { display: flex; align-items: center; padding: 0 var(--space-2) var(--space-2); }
.conventions-page__item--past .conventions-page__name { color: var(--color-muted); }
.conventions-page__text { display: flex; flex: 1; flex-direction: column; gap: 0.125rem; min-width: 0; }
.conventions-page__name { overflow-wrap: anywhere; color: var(--color-ink); font-weight: 600; }
.conventions-page__meta { overflow-wrap: anywhere; color: var(--color-muted); font-size: var(--font-size-md); }
.conventions-page__actions { display: flex; flex-shrink: 0; align-items: center; gap: var(--space-1); }
.conventions-page__badges { display: flex; flex-wrap: wrap; gap: var(--space-1); }
@media (max-width: 40rem) {
    .conventions-page__item { flex-wrap: wrap; }
    .conventions-page__text { flex-basis: 70%; }
    .conventions-page__actions { margin-left: auto; }
}
</style>
