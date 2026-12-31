<script setup lang="ts">
import { ArrowDown, ArrowUp, CircleAlert, GripVertical, Link2, Pencil, Plus, Trash2 } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import DataTable from '../../ui/DataTable.vue';
import EmptyState from '../../ui/EmptyState.vue';
import PageHeader from '../../ui/PageHeader.vue';
import RowActions from '../../ui/RowActions.vue';
import { reducedMotion } from '../../composables/slide.ts';
import { useDeletion } from '../../../application/useDeletion.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { usePagination } from '../../composables/usePagination.ts';
import { useRowMotion } from '../../composables/useRowMotion.ts';
import { useToast } from '../../../application/useToast.ts';
import BulkBar from '../components/shared/BulkBar.vue';
import LinkEditor from '../components/content/LinkEditor.vue';
import SelectCheck from '../components/shared/SelectCheck.vue';
import { placePage } from '../../../domain/products.ts';
import { useLinks } from '../../../application/useLinks.ts';
import { useReorder } from '../../composables/useReorder.ts';
import { useSelection } from '../../composables/useSelection.ts';
import { SortableList } from '../SortableList.ts';
import type { Link } from '../../../domain/contentTypes.ts';
import type { BulkAction } from '../bulkAction.ts';

const { t } = useI18n();
const toast = useToast();
const { links, load, remove, reorder } = useLinks();
const { loaded, failed, loading, fetch } = useLoad(load);
const deletion = useDeletion(toast);
const root = ref<HTMLElement | null>(null);
const animation = reducedMotion() ? 0 : 160;

const editing = ref<Link | null>(null);
const editorOpen = ref(false);

function openEditor(link: Link | null = null) {
    editing.value = link;
    editorOpen.value = true;
}

const pager = usePagination(links);
const pageRows = pager.pageItems;
const selection = useSelection(pageRows);
const locked = computed(() => selection.locked.value);
const titleOf = (id: string) => links.value.find((link) => link.id === id)?.title;
const { move, persist } = useReorder({
    list: links,
    pager,
    root,
    movers: 'tbody tr',
    locked: () => locked.value,
    save: (ids, moved) => toast.attempt(() => reorder(ids), moved ? t('admin.links.moved', { title: titleOf(moved.id), position: moved.position }) : null),
});
const shown = useRowMotion({
    rows: () => pageRows.value,
    view: () => `${pager.page.value}/${pager.pageSize.value}`,
    bulk: () => locked.value || deletion.running.value > 0,
    root: () => root.value,
});

const actions: BulkAction<Link>[] = [{
    key: 'delete',
    tone: 'danger',
    label: (count) => t('admin.links.bulk.delete', { count }, count),
    perform: (link) => remove(link.id),
    confirm: (count) => t('admin.links.bulk.deleteMessage', { count }, count),
    done: 'admin.links.bulk.deleted',
}];

function menuOf(link: Link) {
    const at = links.value.findIndex((candidate) => candidate.id === link.id);
    return [
        { label: t('admin.moveUp'), icon: ArrowUp, disabled: locked.value || at === 0, run: () => move(link.id, -1, '.row-actions__trigger') },
        { label: t('admin.moveDown'), icon: ArrowDown, disabled: locked.value || at === links.value.length - 1, run: () => move(link.id, 1, '.row-actions__trigger') },
        {
            label: t('admin.links.delete'),
            icon: Trash2,
            destructive: true as const,
            disabled: locked.value,
            message: t('admin.links.deleteMessage', { title: link.title }),
            run: () => deletion.run(() => remove(link.id), t('admin.links.deleted')),
        },
    ];
}
</script>

<template>
    <div ref="root" class="links-page">
        <PageHeader :title="t('admin.links.title')" :subtitle="t('admin.links.subtitle')">
            <BaseButton @click="openEditor()"><Plus size="1rem" aria-hidden="true" />{{ t('admin.links.add') }}</BaseButton>
        </PageHeader>

        <BaseCard v-if="failed && !links.length">
            <EmptyState :icon="CircleAlert" :title="t('admin.links.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>
        </BaseCard>

        <EmptyState v-else-if="loaded && !shown.length" :icon="Link2" :title="t('admin.links.empty')" :hint="t('admin.links.emptyHint')" />

        <BaseCard v-else-if="shown.length">
            <SortableList
                :model-value="pageRows"
                target="tbody"
                class="links-page__list"
                handle=".links-page__grip"
                :disabled="locked"
                :animation="animation"
                ghost-class="links-page__ghost"
                @update:model-value="(list) => { links = placePage(links, pager.page.value, pager.pageSize.value, list); }"
                @end="persist()"
            >
                <DataTable :items="links" :pager="pager" :error="failed && !links.length" :disabled="locked" fit @retry="fetch">
                    <template #head>
                        <tr role="row">
                            <th role="columnheader" class="links-page__tight"><SelectCheck :model-value="selection.head()" :label="t('admin.links.bulk.all')" :disabled="locked" data-test="select-all" @update:model-value="selection.setAll" /></th>
                            <th role="columnheader" class="links-page__tight"><span class="visually-hidden">{{ t('admin.links.columns.move') }}</span></th>
                            <th role="columnheader">{{ t('admin.links.columns.link') }}</th>
                            <th role="columnheader" class="links-page__tight"><span class="visually-hidden">{{ t('admin.links.columns.actions') }}</span></th>
                        </tr>
                    </template>
                    <tr v-for="{ item: link, leaving } in shown" :key="link.id" role="row" :class="['links-page__item', { 'data-table__row--selected': selection.has(link.id), 'data-table__row--leaving': leaving }]" :inert="leaving" data-test="link-row" :data-id="link.id">
                        <td role="cell"><SelectCheck :model-value="selection.has(link.id)" :label="t('admin.links.bulk.select', { title: link.title })" :disabled="locked" data-test="select-row" @update:model-value="(checked) => selection.set(link.id, checked)" /></td>
                        <td role="cell">
                            <span
                                :class="['links-page__grip', { 'links-page__grip--off': locked }]"
                                role="button"
                                tabindex="0"
                                :aria-label="t('admin.links.move', { title: link.title })"
                                :aria-disabled="locked || undefined"
                                :title="t('admin.links.move', { title: link.title })"
                                @keydown.up.prevent="move(link.id, -1, '.links-page__grip')"
                                @keydown.down.prevent="move(link.id, 1, '.links-page__grip')"
                            ><GripVertical size="1.125rem" aria-hidden="true" /></span>
                        </td>
                        <td role="cell" class="data-table__cell--wrap links-page__cell">
                            <div class="links-page__content">
                                <span :class="['links-page__tape', `links-page__tape--${link.tape}`]" aria-hidden="true" />
                                <div class="links-page__text">
                                    <p class="links-page__title">{{ link.title }}</p>
                                    <p class="links-page__description">{{ link.description }}</p>
                                    <a class="links-page__url" :href="link.url" :title="link.url" target="_blank" rel="noopener">{{ link.url }}</a>
                                </div>
                            </div>
                        </td>
                        <td role="cell">
                            <div class="links-page__actions">
                                <BaseButton variant="secondary" :aria-label="t('admin.links.editNamed', { title: link.title })" :disabled="locked" @click="openEditor(link)"><Pencil size="0.95rem" aria-hidden="true" />{{ t('admin.links.edit') }}</BaseButton>
                                <RowActions :name="link.title" :items="menuOf(link)" />
                            </div>
                        </td>
                    </tr>
                </DataTable>
            </SortableList>
        </BaseCard>

        <BulkBar :selection="selection" :actions="actions" noun="admin.links.bulk.count" />

        <LinkEditor v-model:open="editorOpen" :link="editing" />
    </div>
</template>

<style scoped>
.links-page { display: flex; flex-direction: column; gap: var(--space-5); }
.links-page__list { min-width: 0; }
.links-page__tight { width: 1%; }
.links-page__grip { display: inline-flex; padding: var(--space-1); border-radius: var(--radius-sm); color: var(--color-muted); cursor: grab; touch-action: none; }
.links-page__grip--off { cursor: not-allowed; opacity: 0.4; }
.links-page__ghost { opacity: 0.4; }
.links-page__content { display: flex; gap: var(--space-3); padding-block: var(--space-2); }
.links-page__tape { flex-shrink: 0; width: 0.5rem; align-self: stretch; border-radius: 0.125rem; }
.links-page__tape--leaf { background: repeating-linear-gradient(-45deg, var(--tape-leaf) 0 0.25rem, var(--tape-leaf-light) 0.25rem 0.5rem); }
.links-page__tape--blossom { background: radial-gradient(circle, var(--tape-blossom-dot) 0 0.1rem, transparent 0.12rem) 0 0 / 0.4rem 0.4rem, var(--tape-blossom); }
.links-page__text { display: flex; flex: 1; flex-direction: column; gap: 0.125rem; min-width: 0; overflow-wrap: anywhere; }
.links-page__title { color: var(--color-ink); font-weight: 600; }
.links-page__description { color: var(--color-muted); }
.links-page__url { color: var(--color-subtle); font-size: var(--font-size-sm); }
.links-page__actions { display: flex; justify-content: flex-end; align-items: center; gap: var(--space-1); }

@media (max-width: 40rem) {
    .links-page :deep(table), .links-page :deep(thead), .links-page :deep(tbody) { display: block; }
    .links-page :deep(.data-table tr) { display: flex; flex-wrap: wrap; align-items: center; border-bottom: 0.0625rem solid var(--color-border); }
    .links-page :deep(.data-table th), .links-page :deep(.data-table td) { position: static; width: auto; height: auto; border-bottom: 0; }
    .links-page :deep(.data-table thead th:not(:first-child)) { display: none; }
    .links-page__cell { flex: 1 1 60%; min-width: 0; }
    .links-page__item td:last-child { margin-left: auto; }
}
</style>
