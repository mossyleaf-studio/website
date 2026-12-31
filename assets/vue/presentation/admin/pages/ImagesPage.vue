<script setup lang="ts">
import { describeError } from '../../../application/describeError.ts';
import { CircleAlert, Image, ImagePlus } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import PageHeader from '../../ui/PageHeader.vue';
import { reducedMotion } from '../../composables/slide.ts';
import { useDeletion } from '../../../application/useDeletion.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { useRowMotion } from '../../composables/useRowMotion.ts';
import { useToast } from '../../../application/useToast.ts';
import { ignoreUnavailable } from '../../composables/unavailableClick.ts';
import ArtworkCard from '../components/content/ArtworkCard.vue';
import BulkBar from '../components/shared/BulkBar.vue';
import SelectCheck from '../components/shared/SelectCheck.vue';
import { useArtworks } from '../../../application/useArtworks.ts';
import { useReorder } from '../../composables/useReorder.ts';
import { useSelection } from '../../composables/useSelection.ts';
import { SortableList } from '../SortableList.ts';
import type { Artwork } from '../../../domain/contentTypes.ts';
import type { BulkAction } from '../bulkAction.ts';

const { t } = useI18n();
const toast = useToast();
const { artworks, load, upload, reorder, remove } = useArtworks();
const { loaded, failed, loading, fetch } = useLoad(load);
const deletion = useDeletion(toast);
const root = ref<HTMLElement | null>(null);
const animation = reducedMotion() ? 0 : 160;
const CARDS = '[data-test="artwork-card"]';

const input = ref<HTMLInputElement | null>(null);
const sending = ref(0);

async function send({ target }: Event) {
    if (!(target instanceof HTMLInputElement)) return;
    const files = [...(target.files ?? [])];
    target.value = '';
    if (!files.length) return;

    sending.value = files.length;
    let added = 0;
    for (const file of files) {
        try {
            await upload(file);
            added += 1;
        } catch (error) {
            toast.error(t('admin.images.uploadFailed', { file: file.name, error: describeError(error) }));
        }
        sending.value -= 1;
    }
    if (added) toast.success(t('admin.images.uploaded', { count: added }, added));
}

const selection = useSelection(artworks);

const actions: BulkAction<Artwork>[] = [{
    key: 'delete',
    tone: 'danger',
    label: (count) => t('admin.images.bulk.delete', { count }, count),
    perform: (artwork) => remove(artwork.id),
    confirm: (count) => t('admin.images.bulk.deleteMessage', { count }, count),
    done: 'admin.images.bulk.deleted',
}];

const { move, persist } = useReorder({
    list: artworks,
    root,
    movers: CARDS,
    locked: () => selection.locked.value,
    save: (ids, moved) => toast.attempt(() => reorder(ids), moved ? t('admin.images.moved', { title: nameOf(moved.id), position: moved.position }) : null),
});

function nameOf(id: string) {
    const at = artworks.value.findIndex((artwork) => artwork.id === id);
    return artworks.value[at]?.alt || t('admin.images.position', { position: at + 1 });
}

const shown = useRowMotion({
    rows: () => artworks.value,
    view: () => '',
    bulk: () => selection.locked.value || deletion.running.value > 0,
    root: () => root.value,
    movers: CARDS,
});
const cards = computed(() => shown.value.length || sending.value);

function removeArtwork(id: string) {
    void deletion.run(() => remove(id), t('admin.images.deleted'));
}
</script>

<template>
    <div ref="root" class="images-page">
        <PageHeader :title="t('admin.images.title')" :subtitle="t('admin.images.summary')" :help="t('admin.images.subtitle')">
            <label :class="['images-page__upload', { 'images-page__upload--busy': sending }]">
                <ImagePlus size="1rem" aria-hidden="true" />
                {{ sending ? t('admin.images.uploading', { count: sending }, sending) : t('admin.images.upload') }}
                <input
                    ref="input"
                    class="visually-hidden"
                    type="file"
                    name="image"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    :aria-disabled="sending > 0 || undefined"
                    @click="ignoreUnavailable($event, sending > 0)"
                    @change="send"
                />
            </label>
        </PageHeader>
        <BaseCard class="images-page__card">
            <p class="images-page__formats">{{ t('admin.images.formats') }}</p>

            <EmptyState v-if="failed && !artworks.length" :icon="CircleAlert" :title="t('admin.images.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>

            <EmptyState v-else-if="loaded && !cards" :icon="Image" :title="t('admin.images.empty')" :hint="t('admin.images.emptyHint')" />

            <div v-if="artworks.length" class="images-page__head">
                <SelectCheck :model-value="selection.head()" :label="t('admin.images.bulk.all')" :disabled="selection.locked.value" data-test="select-all" @update:model-value="selection.setAll">{{ t('admin.selection.all') }}</SelectCheck>
            </div>

            <SortableList
                v-if="cards"
                v-model="artworks"
                class="images-page__grid"
                handle=".artwork-card__grip"
                :disabled="selection.locked.value"
                :animation="animation"
                ghost-class="images-page__ghost"
                @end="persist()"
            >
                <ArtworkCard
                    v-for="({ item: artwork, leaving }, index) in shown"
                    :key="artwork.id"
                    :artwork="artwork"
                    :first="index === 0"
                    :last="index === shown.length - 1"
                    :name="artwork.alt || t('admin.images.position', { position: index + 1 })"
                    :class="{ 'artwork-card--leaving': leaving }"
                    :inert="leaving"
                    :data-id="artwork.id"
                    :selected="selection.has(artwork.id)"
                    :locked="selection.locked.value"
                    @move="(offset, control) => move(artwork.id, offset, control)"
                    @remove="removeArtwork(artwork.id)"
                >
                    <template #select>
                        <SelectCheck :model-value="selection.has(artwork.id)" :label="artwork.alt ? t('admin.images.bulk.selectNamed', { alt: artwork.alt }) : t('admin.images.bulk.select', { position: index + 1 })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(artwork.id, checked)" />
                    </template>
                </ArtworkCard>
            </SortableList>
        </BaseCard>

        <BulkBar :selection="selection" :actions="actions" noun="admin.images.bulk.count" />
    </div>
</template>

<style scoped>
.images-page { display: flex; flex-direction: column; gap: var(--space-5); }
.images-page__card { display: flex; flex-direction: column; gap: var(--space-4); }
.images-page__formats { color: var(--color-muted); font-size: var(--font-size-md); }

.images-page__upload {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 2.375rem;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius);
    background: var(--color-accent);
    color: var(--color-on-accent);
    font-weight: 600;
    font-size: var(--font-size-md);
    cursor: pointer;
}

.images-page__upload:hover { background: var(--color-accent-strong); }
.images-page__upload:has(:focus-visible) { outline: 0.125rem solid var(--color-accent); outline-offset: 0.125rem; }
.images-page__upload--busy { opacity: 0.7; cursor: progress; }

.images-page__grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: var(--space-4); }
.images-page__ghost { opacity: 0.4; }
.images-page__head { display: flex; align-items: center; }
</style>
