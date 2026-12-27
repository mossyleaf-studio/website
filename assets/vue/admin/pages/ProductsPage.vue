<script setup>
import { ArrowDown, ArrowUp, CircleAlert, GripVertical, ImageOff, Layers, Package, Pencil, SearchX, Star, Tags, Languages } from '@lucide/vue';
import { computed, nextTick, ref, watch } from 'vue';
import { VueDraggable } from 'vue-draggable-plus';
import { useI18n } from 'vue-i18n';
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import BaseButton from '../../components/ui/BaseButton.vue';
import BaseCard from '../../components/ui/BaseCard.vue';
import BaseSelect from '../../components/ui/BaseSelect.vue';
import BaseSwitch from '../../components/ui/BaseSwitch.vue';
import EmptyState from '../../components/ui/EmptyState.vue';
import IconButton from '../../components/ui/IconButton.vue';
import PageHeader from '../../components/ui/PageHeader.vue';
import StatusBadge from '../../components/ui/StatusBadge.vue';
import TablePagination from '../../components/ui/TablePagination.vue';
import { PAGE_SIZES, usePagination } from '../../composables/usePagination.js';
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
const pageQuery = computed(() => (page.value > 1 ? { page: page.value } : {}));

watch([query, category, collection], () => pager.goTo(1));
onBeforeRouteUpdate((to) => pager.goTo(pageFromQuery(to.query.page)));

const heading = (product) => product.title || product.displayName;

function saveOrder(message = null) {
    toast.attempt(() => reorder(products.value.map((product) => product.id)), message);
}

async function move(index, offset) {
    const at = start.value + index;
    const product = products.value[at];
    products.value = shift(products.value, at, offset);
    pager.goTo(pageOf(at + offset, pageSize.value));
    saveOrder(t('admin.products.moved', { title: heading(product), position: at + offset + 1 }));
    await nextTick();
    const [up, down] = root.value.querySelectorAll(`[data-reference="${CSS.escape(product.reference)}"] .products-page__actions button`);
    const [pressed, other] = offset < 0 ? [up, down] : [down, up];
    (pressed.ariaDisabled === 'true' ? other : pressed).focus();
}

const selection = useSelection(pageRows);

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
                <div class="products-page__filters">
                    <input v-model="query" class="control control--compact products-page__search" type="search" name="search" :aria-label="t('admin.products.search')" :placeholder="t('admin.products.searchPlaceholder')" data-test="product-search" />
                    <div class="products-page__category"><BaseSelect v-model="category" class="control--compact" :options="categoryOptions" :aria-label="t('admin.products.categoryFilter')" data-test="product-category-filter" /></div>
                    <div class="products-page__category"><BaseSelect v-model="collection" class="control--compact" :options="collectionOptions" :aria-label="t('admin.products.collectionFilter')" data-test="product-collection-filter" /></div>
                </div>
                <p v-if="filtering" class="products-page__note">{{ t('admin.products.filtering') }}</p>

                <EmptyState v-if="!rows.length" :icon="SearchX" :title="t('admin.products.noMatch')" :hint="t('admin.products.noMatchHint')" data-test="products-no-match" />

                <template v-else>
                    <div class="products-page__head">
                        <SelectCheck :model-value="selection.head()" :label="t('admin.products.bulk.all')" :disabled="selection.locked.value" data-test="select-all" @update:model-value="selection.setAll">{{ t('admin.selection.all') }}</SelectCheck>
                    </div>
                    <VueDraggable
                        :model-value="pageRows"
                        tag="ul"
                        class="products-page__list"
                        handle=".products-page__grip"
                        :disabled="filtering || selection.locked.value"
                        :animation="animation"
                        ghost-class="products-page__ghost"
                        @update:model-value="(list) => { products = placePage(products, page, pageSize, list); }"
                        @end="saveOrder()"
                    >
                        <li v-for="(product, index) in pageRows" :key="product.id" :class="['products-page__item', { 'products-page__item--selected': selection.has(product.id) }]" data-test="product-row" :data-reference="product.reference">
                            <SelectCheck :model-value="selection.has(product.id)" :label="t('admin.products.bulk.select', { title: heading(product) })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(product.id, checked)" />
                            <span :class="['products-page__grip', { 'products-page__grip--off': filtering || selection.locked.value }]" :title="t('admin.products.move', { title: heading(product) })"><GripVertical size="1.125rem" aria-hidden="true" /></span>
                            <div class="products-page__thumb">
                                <img v-if="product.photos.length" :src="product.photos[0].thumbUrl" alt="" :width="product.photos[0].thumbWidth" :height="product.photos[0].thumbHeight" loading="lazy" />
                                <ImageOff v-else size="1.25rem" aria-hidden="true" />
                            </div>
                            <div class="products-page__text">
                                <RouterLink class="products-page__name" :title="heading(product)" :to="{ name: 'product', params: { id: product.id }, query: pageQuery }">{{ heading(product) }}</RouterLink>
                                <p class="products-page__meta">{{ product.reference }} · {{ product.category.name }}<template v-if="product.collection"> · {{ collectionLabel(product.collection, currentLanguage()) }}</template></p>
                                <div class="products-page__chips">
                                    <StatusBadge v-if="product.picked" :icon="Star" data-test="product-picked">{{ t('admin.products.picked') }}</StatusBadge>
                                    <StatusBadge v-if="product.retired" data-test="product-retired">{{ t('admin.products.retired') }}</StatusBadge>
                                    <StatusBadge v-for="gap in completeness(product)" :key="gap" tone="warning" :icon="GAP_ICONS[gap]" data-test="product-chip">{{ t(`admin.products.chips.${gap}`) }}</StatusBadge>
                                </div>
                            </div>
                            <p class="products-page__price tabular">{{ formatPrice(product.price, intlLocale()) }}</p>
                            <p class="products-page__stock tabular">{{ totalStock(product) > 0 ? t('admin.products.stock', { count: totalStock(product) }) : t('admin.products.soldOut') }}</p>
                            <BaseSwitch
                                :model-value="product.visible"
                                :label="t('admin.products.visible', { title: heading(product) })"
                                :disabled="(product.retired && !product.visible) || selection.locked.value"
                                data-test="product-visibility"
                                @update:model-value="(visible) => toggle(product, visible)"
                            />
                            <div class="products-page__actions">
                                <IconButton :icon="ArrowUp" :label="t('admin.products.moveUp', { title: heading(product) })" :disabled="filtering || selection.locked.value || !canShift(start + index, -1, products.length)" @click="move(index, -1)" />
                                <IconButton :icon="ArrowDown" :label="t('admin.products.moveDown', { title: heading(product) })" :disabled="filtering || selection.locked.value || !canShift(start + index, 1, products.length)" @click="move(index, 1)" />
                                <RouterLink class="products-page__edit" :to="{ name: 'product', params: { id: product.id }, query: pageQuery }" tabindex="-1" aria-hidden="true" :title="t('admin.products.edit', { title: heading(product) })" data-test="product-edit">
                                    <Pencil size="1.125rem" aria-hidden="true" />
                                </RouterLink>
                            </div>
                        </li>
                    </VueDraggable>
                    <TablePagination
                        v-if="rows.length > PAGE_SIZES[0]"
                        v-model:page-size="pageSize"
                        :page="page"
                        :from="pager.from.value"
                        :to="pager.to.value"
                        :total="pager.total.value"
                        :disabled="selection.locked.value"
                        data-test="products-pagination"
                        @go="pager.goTo"
                    />
                </template>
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
.products-page__filters { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.products-page__search { flex: 0 1 20rem; }
.products-page__category { display: grid; flex: 0 1 16rem; min-width: 10rem; }
.products-page__note { color: var(--color-muted); font-size: var(--font-size-md); }
.products-page__list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; border-top: 0.0625rem solid var(--color-border); }

.products-page__item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-2);
    border-bottom: 0.0625rem solid var(--color-border);
    background: var(--color-surface);
    transition: background var(--transition);
}

.products-page__item:hover { background: var(--color-hover); }
.products-page__item--selected,
.products-page__item--selected:hover { background: var(--color-accent-soft); }
.products-page__head { display: flex; align-items: center; padding: var(--space-2) var(--space-2) 0; }

.products-page__grip { display: inline-flex; color: var(--color-muted); cursor: grab; touch-action: none; }
.products-page__grip--off { cursor: not-allowed; opacity: 0.4; }
.products-page__ghost { opacity: 0.4; }

.products-page__thumb {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 3.5rem;
    height: 3.5rem;
    overflow: hidden;
    border: 0.0625rem solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-bg);
    color: var(--color-subtle);
}

.products-page__thumb img { width: 100%; height: 100%; object-fit: cover; }

.products-page__text { display: flex; flex: 1; flex-direction: column; gap: 0.125rem; min-width: 0; }
.products-page__name { overflow: hidden; color: var(--color-ink); font-weight: 600; text-decoration: none; text-overflow: ellipsis; white-space: nowrap; }
.products-page__name:hover { text-decoration: underline; }
.products-page__meta { color: var(--color-muted); font-size: var(--font-size-sm); }
.products-page__chips { display: flex; flex-wrap: wrap; gap: var(--space-1); }
.products-page__chips:empty { display: none; }
.products-page__price { min-width: 4.5rem; font-weight: 600; text-align: right; }
.products-page__stock { min-width: 6rem; color: var(--color-muted); font-size: var(--font-size-md); }
.products-page__actions { display: flex; flex-shrink: 0; align-items: center; gap: var(--space-1); }

.products-page__edit {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border: 0.0625rem solid transparent;
    border-radius: var(--radius);
    color: var(--color-muted);
}

.products-page__edit:hover { border-color: var(--color-border); background: var(--color-bg); color: var(--color-ink); }

@media (max-width: 40rem) {
    .products-page__item { flex-wrap: wrap; }
    .products-page__text { flex-basis: calc(100% - 10.25rem); }
    .products-page__price, .products-page__stock { min-width: 0; text-align: left; }
    .products-page__actions { margin-left: auto; }
}
</style>
