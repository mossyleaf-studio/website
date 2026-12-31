<script setup lang="ts">
import { CalendarDays, CircleAlert, Plus } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import PageHeader from '../../ui/PageHeader.vue';
import { useDeletion } from '../../../application/useDeletion.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { usePagination } from '../../composables/usePagination.ts';
import { useRowMotion } from '../../composables/useRowMotion.ts';
import { useToast } from '../../../application/useToast.ts';
import BulkBar from '../components/shared/BulkBar.vue';
import ConventionEditor from '../components/conventions/ConventionEditor.vue';
import ConventionList from '../components/conventions/ConventionList.vue';
import { splitConventions } from '../../../domain/conventions.ts';
import { useSelection } from '../../composables/useSelection.ts';
import { useConventions } from '../../../application/useConventions.ts';
import type { Convention } from '../../../domain/contentTypes.ts';
import type { BulkAction } from '../bulkAction.ts';

const { t } = useI18n();
const toast = useToast();
const { conventions, load, remove, show, hide } = useConventions();
const { loaded, failed, loading, fetch } = useLoad(load);
const deletion = useDeletion(toast);
const root = ref<HTMLElement | null>(null);

const groups = computed(() => splitConventions(conventions.value));
const lists = (['upcoming', 'past'] as const).map((group) => {
    const items = computed(() => groups.value[group]);
    const pager = usePagination(items);
    const shown = useRowMotion({
        rows: () => pager.pageItems.value,
        view: () => `${pager.page.value}/${pager.pageSize.value}`,
        bulk: (): boolean => selection.locked.value || deletion.running.value > 0,
        root: () => root.value,
        movers: `[data-test="conventions-${group}"] tbody tr`,
    });
    return { group, items, pager, shown };
});
const editing = ref<Convention | null>(null);
const editorOpen = ref(false);

function openEditor(convention: Convention | null = null) {
    editing.value = convention;
    editorOpen.value = true;
}

const selection = useSelection(computed(() => lists.flatMap(({ pager }) => pager.pageItems.value)));

const actions: BulkAction<Convention>[] = [{
    key: 'delete',
    tone: 'danger',
    label: (count) => t('admin.conventions.bulk.delete', { count }, count),
    perform: (convention) => remove(convention.id),
    confirm: (count) => t('admin.conventions.bulk.deleteMessage', { count }, count),
    done: 'admin.conventions.bulk.deleted',
}];

function toggle(convention: Convention, shown: boolean) {
    void toast.attempt(() => (shown ? show(convention.id) : hide(convention.id)));
}

function confirmRemove(convention: Convention) {
    void deletion.run(() => remove(convention.id), t('admin.conventions.deleted'));
}
</script>

<template>
    <div ref="root" class="conventions-page">
        <PageHeader :title="t('admin.conventions.title')" :subtitle="t('admin.conventions.summary')" :help="t('admin.conventions.subtitle')">
            <BaseButton data-test="convention-add" @click="openEditor()"><Plus size="1rem" aria-hidden="true" />{{ t('admin.conventions.add') }}</BaseButton>
        </PageHeader>

        <BaseCard v-if="failed && !conventions.length">
            <EmptyState :icon="CircleAlert" :title="t('admin.conventions.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>
        </BaseCard>

        <EmptyState v-else-if="loaded && lists.every((list) => !list.shown.value.length)" :icon="CalendarDays" :title="t('admin.conventions.empty')" :hint="t('admin.conventions.emptyHint')" />

        <ConventionList
            v-for="list in lists"
            :key="list.group"
            :group="list.group"
            :items="list.items.value"
            :pager="list.pager"
            :selection="selection"
            :shown="list.shown.value"
            :failed="failed"
            @retry="fetch"
            @edit="openEditor"
            @toggle="toggle"
            @remove="confirmRemove"
        />

        <BulkBar :selection="selection" :actions="actions" noun="admin.conventions.bulk.count" />

        <ConventionEditor v-model:open="editorOpen" :convention="editing" />
    </div>
</template>

<style scoped>
.conventions-page { display: flex; flex-direction: column; gap: var(--space-5); }
</style>
