<script setup lang="ts">
import { CircleAlert, SearchX, ShoppingBag, FlaskConical } from '@lucide/vue';
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import DataTable from '../../ui/DataTable.vue';
import EmptyState from '../../ui/EmptyState.vue';
import ListToolbar from '../../ui/ListToolbar.vue';
import PageHeader from '../../ui/PageHeader.vue';
import StatusBadge from '../../ui/StatusBadge.vue';
import { usePagination } from '../../composables/usePagination.ts';
import { useRowMotion } from '../../composables/useRowMotion.ts';
import { dateFormat, intlLocale } from '../../../i18n/locale.ts';
import BulkBar from '../components/shared/BulkBar.vue';
import OrderStatusBadge from '../components/orders/OrderStatusBadge.vue';
import SelectCheck from '../components/shared/SelectCheck.vue';
import { formatPrice } from '../../../i18n/money.ts';
import { countryName } from '../../../i18n/countryName.ts';
import { deleteSkip, ordersOfTab, searchOrders, shipSkip, TABS, tabCounts } from '../../../domain/orders.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { useOrders } from '../../../application/useOrders.ts';
import { useSelection } from '../../composables/useSelection.ts';
import type { Order } from '../../../domain/salesTypes.ts';
import type { BulkAction } from '../bulkAction.ts';

const { t } = useI18n();
const { orders, load, ship, remove } = useOrders();
const { loaded, failed, loading, fetch: reload } = useLoad(load);

const tab = ref<(typeof TABS)[number]>('toShip');
const query = ref('');

const matches = computed(() => searchOrders(orders.value, query.value));
const counts = computed(() => tabCounts(matches.value));
const rows = computed(() => ordersOfTab(matches.value, tab.value));
const locale = intlLocale();
const day = dateFormat({ dateStyle: 'medium' });

const pager = usePagination(rows);
const pageRows = pager.pageItems;
watch([tab, query], () => pager.goTo(1));

const selection = useSelection(pageRows);

const root = useTemplateRef<HTMLElement>('root');
const shown = useRowMotion({
    rows: () => pageRows.value,
    view: () => [tab.value, query.value, pager.page.value, pager.pageSize.value].join('\n'),
    bulk: () => selection.locked.value,
    root: () => root.value,
});

const actions: BulkAction<Order>[] = [
    {
        key: 'ship',
        label: (count) => t('admin.orders.bulk.ship', { count }, count),
        skip: shipSkip,
        perform: (order) => ship(order.id, ''),
        confirm: (count) => t('admin.orders.bulk.shipMessage', { count }, count),
        done: 'admin.orders.bulk.shipped',
    },
    {
        key: 'delete',
        tone: 'danger',
        label: (count) => t('admin.orders.bulk.delete', { count }, count),
        skip: deleteSkip,
        perform: (order) => remove(order.id),
        confirm: (count) => t('admin.orders.bulk.deleteMessage', { count }, count),
        done: 'admin.orders.bulk.deleted',
    },
];
</script>

<template>
    <div ref="root" class="orders-page">
        <PageHeader :title="t('admin.orders.title')" :subtitle="t('admin.orders.subtitle')" />

        <BaseCard class="orders-page__card">
            <EmptyState v-if="failed && !orders.length" :icon="CircleAlert" :title="t('admin.orders.loadFailed')" :hint="t('common.error')" data-test="orders-failed">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="reload">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>

            <p v-else-if="!loaded && !orders.length" class="orders-page__note" role="status" data-test="orders-loading">{{ t('admin.orders.loading') }}</p>

            <EmptyState v-else-if="!orders.length && !shown.length" :icon="ShoppingBag" :title="t('admin.orders.empty')" :hint="t('admin.orders.emptyHint')" data-test="orders-empty" />

            <template v-else>
                <ListToolbar :count="t('admin.orders.count', { count: rows.length }, rows.length)">
                    <div class="segmented orders-page__tabs" role="group" :aria-label="t('admin.orders.tabsLabel')">
                        <button v-for="name in TABS" :key="name" type="button" class="segmented__item orders-page__tab" :data-state="tab === name ? 'on' : 'off'" :aria-pressed="tab === name" :data-test="`order-tab-${name}`" @click="tab = name">
                            {{ t(`admin.orders.tabs.${name}`) }}<span class="orders-page__count tabular" :data-test="`order-count-${name}`">{{ counts[name] }}</span>
                        </button>
                    </div>
                    <input v-model="query" class="control control--compact" type="search" name="search" :aria-label="t('admin.orders.search')" :placeholder="t('admin.orders.searchPlaceholder')" data-test="order-search" />
                </ListToolbar>

                <EmptyState v-if="!matches.length && !shown.length" :icon="SearchX" :title="t('admin.orders.noMatch')" :hint="t('admin.orders.noMatchHint')" data-test="orders-no-match" />

                <EmptyState v-else-if="!shown.length && query.trim()" :icon="SearchX" :title="t('admin.orders.noMatchInTab')" :hint="t('admin.orders.noMatchInTabHint')" data-test="orders-tab-no-match" />

                <EmptyState v-else-if="!shown.length" :icon="ShoppingBag" :title="t(`admin.orders.emptyTab.${tab}`)" :hint="t('admin.orders.emptyTabHint')" data-test="orders-tab-empty" />

                <DataTable v-else :items="rows" :pager="pager" :error="failed && !orders.length" :disabled="selection.locked.value" pager-test="orders-pagination" @retry="reload">
                    <template #head>
                        <tr>
                            <th class="orders-page__check"><SelectCheck :model-value="selection.head()" :label="t('admin.orders.bulk.all')" :disabled="selection.locked.value" data-test="select-all" @update:model-value="selection.setAll" /></th>
                            <th class="data-table__cell--pin">{{ t('admin.orders.columns.reference') }}</th>
                            <th>{{ t('admin.orders.columns.date') }}</th>
                            <th class="orders-page__customer">{{ t('admin.orders.columns.customer') }}</th>
                            <th class="orders-page__country">{{ t('admin.orders.columns.country') }}</th>
                            <th class="data-table__cell--number">{{ t('admin.orders.columns.items') }}</th>
                            <th class="data-table__cell--number">{{ t('admin.orders.columns.total') }}</th>
                            <th>{{ t('admin.orders.columns.status') }}</th>
                        </tr>
                    </template>
                    <tr v-for="{ item: order, leaving } in shown" :key="order.id" :class="{ 'data-table__row--selected': selection.has(order.id), 'data-table__row--leaving': leaving }" :inert="leaving || undefined" data-test="order-row" :data-reference="order.reference">
                        <td class="orders-page__check"><SelectCheck :model-value="selection.has(order.id)" :label="t('admin.orders.bulk.select', { reference: order.reference })" :disabled="selection.locked.value" data-test="select-row" @update:model-value="(checked) => selection.set(order.id, checked)" /></td>
                        <td class="data-table__cell--pin">
                            <RouterLink class="orders-page__link" :to="{ name: 'order', params: { id: order.id } }" :aria-label="t('admin.orders.open', { reference: order.reference })">{{ order.reference }}</RouterLink>
                            <span v-if="order.test" class="orders-page__test"><StatusBadge :icon="FlaskConical" data-test="order-test">{{ t('admin.orders.test') }}</StatusBadge></span>
                        </td>
                        <td class="orders-page__muted">{{ day.format(new Date(order.placedAt)) }}</td>
                        <td class="data-table__cell--truncate orders-page__customer" :title="order.name">{{ order.name }}</td>
                        <td class="data-table__cell--truncate orders-page__country orders-page__muted" :title="countryName(order.country, locale)">{{ countryName(order.country, locale) }}</td>
                        <td class="data-table__cell--number orders-page__muted">{{ order.units }}</td>
                        <td class="data-table__cell--number orders-page__total">{{ formatPrice(order.total, locale) }}</td>
                        <td><OrderStatusBadge :status="order.status" /></td>
                    </tr>
                </DataTable>
            </template>
        </BaseCard>

        <BulkBar :selection="selection" :actions="actions" noun="admin.orders.bulk.count" />
    </div>
</template>

<style scoped>
.orders-page { display: flex; flex-direction: column; gap: var(--space-5); }
.orders-page__card { display: flex; flex-direction: column; gap: var(--space-4); }
.orders-page__note { color: var(--color-muted); }
.orders-page__tabs { align-self: center; max-width: 100%; }
.orders-page__tab { display: inline-flex; flex: auto; flex-wrap: wrap; align-items: center; justify-content: center; column-gap: var(--space-2); }
.orders-page__count { font-weight: 400; }
.orders-page__check { width: 2.5rem; }
.orders-page__customer { width: 30%; }
.orders-page__country { width: 18%; }
.orders-page__muted { color: var(--color-muted); font-size: var(--font-size-sm); }
.orders-page__total { font-weight: 600; }
.orders-page__link { color: var(--color-ink); font-weight: 600; text-decoration: none; }
.orders-page__link:hover { text-decoration: underline; }
.orders-page__test { display: block; line-height: 1; }
</style>
