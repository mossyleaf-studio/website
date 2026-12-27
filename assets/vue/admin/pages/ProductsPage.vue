<script setup>
import { Archive, ArrowDown, ArrowUp, CircleAlert, GripVertical, ImageOff, Layers, Package, Pencil, SearchX, Star, Tags, Languages } from '@lucide/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { useI18n } from 'vue-i18n';
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import BaseButton from '../../components/ui/BaseButton.vue';
import BaseCard from '../../components/ui/BaseCard.vue';
import BaseSelect from '../../components/ui/BaseSelect.vue';
import BaseSwitch from '../../components/ui/BaseSwitch.vue';
import DataTable from '../../components/ui/DataTable.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import ListToolbar from '../../components/ui/ListToolbar.vue';
import PageHeader from '../../components/ui/PageHeader.vue';
import RowActions from '../../components/ui/RowActions.vue';
import StatusBadge from '../../components/ui/StatusBadge.vue';
import { reducedMotion, slideThrough } from '../../composables/slide.js';
import { PAGE_SIZES, usePagination } from '../../composables/usePagination.js';
import { useRowMotion } from '../../composables/useRowMotion.js';
import { useToast } from '../../composables/useToast.js';
import { currentLanguage, intlLocale } from '../../i18n/locale.js';
import BulkBar from '../components/BulkBar.vue';
import CategoryNames from '../components/CategoryNames.vue';
import CollectionSettings from '../components/CollectionSettings.vue';
import SelectCheck from '../components/SelectCheck.vue';
import { formatPrice } from '../../site/money.js';
import { canShift, collectionLabel, completeness, filterProducts, pageFromQuery, pageOf, pickSkip, placePage, shift, totalStock, unpickSkip } from '../products.js';
import { useSelection } from '../useSelection.js';
import { useCategories, useCollections, useProducts } from '../useShop.js';

const GAP_ICONS = { noPhoto: ImageOff, frenchMissing: Languages };
const { t } = useI18n();
const toast = useToast();
const route = useRoute();
const router = useRouter();
const root = ref(null);
const { products, load, show, hide, pick, unpick, reorder } = useProducts();
const { categories, load: loadCategories } = useCategories();
const { collections, load: loadCollections } = useCollections();
const loaded = ref(false);
const failed = ref(false);

function fetchProducts() {
    failed.value = false;
    load().then(() => { loaded.value = true; }, () => { failed.value = true; });
}

fetchProducts();
loadCategories();
loadCollections();

const animation = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160;

const query = ref('');
const category = ref('');
const collection = ref('');
const namesOpen = ref(false);
const collectionsOpen = ref(false);

const filtering = computed(() => query.value.trim() !== '' || category.value !== '' || collection.value !== '');
const rows = computed(() => filterProducts(products.value, { query: query.value, category: category.value, collection: collection.value }));
const categoryOptions = computed(() => [{ value: '', label: t('admin.products.allCategories') }, ...categories.value.map((entry) => ({ value: entry.id, label: entry.name }))]);

const collectionOptions = computed(() => [
    { value: '', label: t('admin.products.allCollections') },
    { value: 'none', label: t('admin.products.noCollection') },
    ...collections.value.map((entry) => ({ value: entry.id, label: collectionLabel(entry, currentLanguage()) })),
]);

const page = ref(pageFromQuery(route.query.page));
const pageSize = ref(PAGE_SIZES[0]);
watch(page, (number) => router.replace({ query: { ...route.query, page: number > 1 ? number : undefined } }));
const pager = usePagination(rows, PAGE_SIZES[0], { page, pageSize });
const pageRows = pager.pageItems;
const start = computed(() => (page.value - 1) * pageSize.value);
const edit = (product) => router.push({ name: 'product', params: { id: product.id }, query: pageQuery.value });
const pageQuery = computed(() => (page.value > 1 ? { page: page.value } : {}));

watch([query, category, collection], () => pager.goTo(1));
onBeforeRouteUpdate((to) => pager.goTo(pageFromQuery(to.query.page)));

const heading = (product) => product.title || product.displayName;
const metaOf = (product) => [product.reference, product.category.name, product.collection && collectionLabel(product.collection, currentLanguage())].filter(Boolean).join(' · ');

function saveOrder(message = null) {
    toast.attempt(() => reorder(products.value.map((product) => product.id)), message);
}

async function move(product, offset, control) {
    const at = products.value.findIndex((candidate) => candidate.id === product.id);
    if (locked.value || !canShift(at, offset, products.value.length)) return;
    const target = pageOf(at + offset, pageSize.value);
    const reorderRows = () => {
        products.value = shift(products.value, at, offset);
        pager.goTo(target);
    };
    const slides = target === page.value && !reducedMotion();
    if (slides) slideThrough(root.value, reorderRows, () => root.value.querySelectorAll('tbody tr'));
    else reorderRows();
    saveOrder(t('admin.products.moved', { title: heading(product), position: at + offset + 1 }));
    await nextTick();
    root.value.querySelector(`[data-reference="${CSS.escape(product.reference)}"] ${control}`)?.focus();
}

function menuOf(product, index) {
    const at = start.value + index;
    const stays = (offset) => locked.value || !canShift(at, offset, products.value.length);
    return [
        { label: t('admin.products.edit'), icon: Pencil, test: 'product-edit', run: () => edit(product) },
        { label: t('admin.products.moveUp'), icon: ArrowUp, disabled: stays(-1), run: () => move(product, -1, '.row-actions__trigger') },
        { label: t('admin.products.moveDown'), icon: ArrowDown, disabled: stays(1), run: () => move(product, 1, '.row-actions__trigger') },
    ];
}

function badgesOf(product) {
    return [
        product.picked && { key: 'picked', test: 'product-picked', icon: Star, tone: 'neutral', text: t('admin.products.picked') },
        product.retired && { key: 'retired', test: 'product-retired', icon: Archive, tone: 'neutral', text: t('admin.products.retired') },
        ...completeness(product).map((gap) => ({ key: gap, test: 'product-chip', icon: GAP_ICONS[gap], tone: 'warning', text: t(`admin.products.chips.${gap}`) })),
    ].filter(Boolean);
}

function freezeWidths({ item }) {
    [...item.cells].forEach((cell) => { cell.style.width = `${cell.offsetWidth}px`; });
}

function freeWidths({ item }) {
    [...item.cells].forEach((cell) => { cell.style.width = ''; });
}

const selection = useSelection(pageRows);
const locked = computed(() => filtering.value || selection.locked.value);
const shown = useRowMotion({
    rows: () => pageRows.value,
    view: () => [query.value, category.value, collection.value, page.value, pageSize.value].join('\n'),
    bulk: () => selection.locked.value,
    root: () => root.value,
});

function showSkip(product) {
    if (product.retired) return 'retired';
    return product.visible ? 'alreadyShown' : null;
}

const actions = [
    { key: 'show', label: (count) => t('admin.products.bulk.show', { count }, count), skip: showSkip, perform: (product) => show(product.id), done: 'admin.products.bulk.shown' },
    { key: 'hide', tone: 'secondary', label: (count) => t('admin.products.bulk.hide', { count }, count), skip: (product) => (product.visible ? null : 'alreadyHidden'), perform: (product) => hide(product.id), done: 'admin.products.bulk.hidden' },
    { key: 'pick', label: (count) => t('admin.products.bulk.pick', { count }, count), skip: pickSkip, perform: (product) => pick(product.id), done: 'admin.products.bulk.picked' },
    { key: 'unpick', tone: 'secondary', label: (count) => t('admin.products.bulk.unpick', { count }, count), skip: unpickSkip, perform: (product) => unpick(product.id), done: 'admin.products.bulk.unpicked' },
];

function toggle(product, visible) {
    toast.attempt(() => (visible ? show(product.id) : hide(product.id)));
}
</script>

<template>
    <div ref="root" class="products-page">
        <PageHeader :title="t('admin.products.title')" :subtitle="t('admin.products.summary')" :help="t('admin.products.subtitle')">
            <BaseButton variant="secondary" data-test="category-names-open" @click="namesOpen = true"><Tags size="1rem" aria-hidden="true" />{{ t('admin.products.categoryNames') }}</BaseButton>
            <BaseButton variant="secondary" data-test="collections-open" @click="collectionsOpen = true"><Layers size="1rem" aria-hidden="true" />{{ t('admin.products.collectionSettings') }}</BaseButton>
        </PageHeader>

        <BaseCard v-if="failed || loaded || products.length" class="products-page__card">
            <EmptyState v-if="failed && !products.length" :icon="CircleAlert" :title="t('admin.products.loadFailed')" :hint="t('common.error')" data-test="products-failed">
                <BaseButton variant="secondary" @click="fetchProducts">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>

            <EmptyState v-else-if="loaded && !products.length" :icon="Package" :title="t('admin.products.empty')" :hint="t('admin.products.emptyHint')" data-test="products-empty" />

            <template v-else-if="products.length">
                <ListToolbar :count="t('admin.products.count', { count: rows.length }, rows.length)">
                    <input v-model="query" class="control control--compact" type="search" name="search" :aria-label="t('admin.products.search')" :placeholder="t('admin.products.searchPlaceholder')" data-test="product-search" />
                    <div class="products-page__category"><BaseSelect v-model="category" class="control--compact" :options="categoryOptions" :aria-label="t('admin.products.categoryFilter')" data-test="product-category-filter" /></div>
                    <div class="products-page__category"><BaseSelect v-model="collection" class="control--compact" :options="collectionOptions" :aria-label="t('admin.products.collectionFilter')" data-test="product-collection-filter" /></div>
                </ListToolbar>
                <p v-if="filtering" class="products-page__note">{{ t('admin.products.filtering') }}</p>

                <EmptyState v-if="!rows.length" :icon="SearchX" :title="t('admin.products.noMatch')" :hint="t('admin.products.noMatchHint')" data-test="products-no-match" />

                <VueDraggable
                    v-else
                    :model-value="pageRows"
                    target="tbody"
                    class="products-page__list"
                    handle=".products-page__grip"
                    :disabled="locked"
                    :animation="animation"
                    ghost-class="products-page__ghost"
                    @choose="freezeWidths"
                    @unchoose="freeWidths"
                    @update:model-value="(list) => { products = placePage(products, page, pageSize, list); }"
                    @end="saveOrder()"
                >
                    <DataTable :items="rows" :pager="pager" :error="failed && !products.length" :disabled="selection.locked.value" pager-test="products-pagination" @retry="fetchProducts">
                        <template #head>
                            <tr>
                                <th class="products-page__tight"><SelectCheck :model-value="selection.head()" :label="t('admin.products.bulk.all')" :disabled="selection.locked.value" data-test="select-all" @update:model-value="selection.setAll" /></th>
                                <th class="products-page__tight"><span class="visually-hidden">{{ t('admin.products.columns.move') }}</span></th>
                                <th class="products-page__tight"><span class="visually-hidden">{{ t('admin.products.columns.picture') }}</span></th>
                                <th class="data-table__cell--pin">{{ t('admin.products.columns.product') }}</th>
                                <th class="products-page__tight"><span class="visually-hidden">{{ t('admin.products.columns.badges') }}</span></th>
                                <th class="data-table__cell--number products-page__tight">{{ t('admin.products.columns.price') }}</th>
                                <th class="data-table__cell--number products-page__tight">{{ t('admin.products.columns.stock') }}</th>
                                <th class="products-page__tight">{{ t('admin.products.columns.shown') }}</th>
                                <th class="products-page__tight"><span class="visually-hidden">{{ t('admin.products.columns.actions') }}</span></th>
                            </tr>
                        </template>
                        <tr v-for="({ item: product, leaving }, index) in shown" :key="product.id" :class="['products-page__item', { 'data-table__row--selected': selection.has(product.id), 'data-table__row--leaving': leaving }]" :inert="leaving || undefined" data-test="product-row" :data-reference="product.reference">
                            <td><SelectCheck :model-value="selection.has(product.id)" :label="t('admin.products.bulk.select', { title: heading(product) })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(product.id, checked)" /></td>
                            <td>
                                <span
                                    :class="['products-page__grip', { 'products-page__grip--off': locked }]"
                                    role="button"
                                    tabindex="0"
                                    :aria-label="t('admin.products.move', { title: heading(product) })"
                                    :aria-disabled="locked || undefined"
                                    :title="t('admin.products.move', { title: heading(product) })"
                                    @keydown.up.prevent="move(product, -1, '.products-page__grip')"
                                    @keydown.down.prevent="move(product, 1, '.products-page__grip')"
                                ><GripVertical size="1.125rem" aria-hidden="true" /></span>
                            </td>
                            <td>
                                <div class="products-page__thumb">
                                    <img v-if="product.photos.length" :src="product.photos[0].thumbUrl" alt="" :width="product.photos[0].thumbWidth" :height="product.photos[0].thumbHeight" loading="lazy" />
                                    <ImageOff v-else size="1.25rem" aria-hidden="true" />
                                </div>
                            </td>
                            <td class="data-table__cell--truncate data-table__cell--pin products-page__text">
                                <RouterLink class="products-page__name" :title="heading(product)" :to="{ name: 'product', params: { id: product.id }, query: pageQuery }">{{ heading(product) }}</RouterLink>
                                <p class="products-page__meta" :title="metaOf(product)">{{ metaOf(product) }}</p>
                            </td>
                            <td>
                                <span class="products-page__chips">
                                    <span v-for="badge in badgesOf(product)" :key="badge.key" :title="badge.text" :data-test="badge.test">
                                        <StatusBadge :tone="badge.tone" :icon="badge.icon"><span :class="{ 'visually-hidden': badgesOf(product).length > 1 }">{{ badge.text }}</span></StatusBadge>
                                    </span>
                                </span>
                            </td>
                            <td class="data-table__cell--number products-page__price">{{ formatPrice(product.price, intlLocale()) }}</td>
                            <td class="data-table__cell--number products-page__stock">{{ totalStock(product) > 0 ? totalStock(product) : t('admin.products.soldOut') }}</td>
                            <td>
                                <BaseSwitch
                                    :model-value="product.visible"
                                    :label="t('admin.products.visible', { title: heading(product) })"
                                    :disabled="(product.retired && !product.visible) || selection.locked.value"
                                    data-test="product-visibility"
                                    @update:model-value="(visible) => toggle(product, visible)"
                                />
                            </td>
                            <td><RowActions :name="heading(product)" :items="menuOf(product, index)" /></td>
                        </tr>
                    </DataTable>
                </VueDraggable>
            </template>
        </BaseCard>

        <BulkBar :selection="selection" :actions="actions" noun="admin.products.bulk.count" />

        <CategoryNames v-model:open="namesOpen" />
        <CollectionSettings v-model:open="collectionsOpen" />
    </div>
</template>

<style scoped>
.products-page { display: flex; flex-direction: column; gap: var(--space-5); }
.products-page__card { display: flex; flex-direction: column; gap: var(--space-4); }
.products-page__category { display: grid; flex: 0 1 11rem; min-width: 9rem; }
.products-page__note { color: var(--color-muted); font-size: var(--font-size-md); }
.products-page__list { min-width: 0; }
.products-page__tight { width: 1%; }

.products-page__grip { display: inline-flex; padding: var(--space-1); border-radius: var(--radius-sm); color: var(--color-muted); cursor: grab; touch-action: none; }
.products-page__grip--off { cursor: not-allowed; opacity: 0.4; }
.products-page__ghost { opacity: 0.4; }

.products-page__thumb {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    overflow: hidden;
    border: 0.0625rem solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    color: var(--color-subtle);
}

.products-page__thumb img { width: 100%; height: 100%; object-fit: cover; }

.products-page__text { width: 100%; line-height: 1.3; }
.products-page__name { display: block; overflow: hidden; color: var(--color-ink); font-weight: 600; text-decoration: none; text-overflow: ellipsis; }
.products-page__name:hover { text-decoration: underline; }
.products-page__meta { overflow: hidden; color: var(--color-muted); font-size: var(--font-size-sm); text-overflow: ellipsis; }
.products-page__chips { display: flex; gap: var(--space-1); }
.products-page__price { font-weight: 600; }
.products-page__stock { color: var(--color-muted); }
</style>
