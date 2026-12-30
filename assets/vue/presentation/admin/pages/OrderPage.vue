<script setup>
import { ArrowLeft, CircleAlert, Copy, ExternalLink, PackageX, FlaskConical } from '@lucide/vue';
import { computed, nextTick, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import DataTable from '../../ui/DataTable.vue';
import EmptyState from '../../ui/EmptyState.vue';
import FactList from '../../ui/FactList.vue';
import PageHeader from '../../ui/PageHeader.vue';
import StatusBadge from '../../ui/StatusBadge.vue';
import { useToast } from '../../../application/useToast.js';
import { dateFormat, intlLocale, LANGUAGES } from '../../../i18n/locale.js';
import OrderActions from '../components/orders/OrderActions.vue';
import OrderStatusBadge from '../components/orders/OrderStatusBadge.vue';
import { formatPrice } from '../../../i18n/money.js';
import { countryName } from '../../../i18n/countryName.js';
import { actionsFor, addressLines, mailtoOf } from '../../../domain/orders.js';
import { useLoad } from '../../../application/useLoad.js';
import { useOrders } from '../../../application/useOrders.js';

const props = defineProps({
    id: { type: String, required: true },
});

const { t } = useI18n();
const toast = useToast();
const { orders, load } = useOrders();
const { loaded, failed, fetch: reload } = useLoad(load);

const root = useTemplateRef('root');

async function retry() {
    await reload();
    await nextTick();
    const again = root.value?.querySelector('[data-test="order-failed"] button');
    if (again) again.focus();
    else if (document.activeElement === document.body) root.value?.querySelector('a')?.focus();
}

const order = computed(() => orders.value.find((candidate) => candidate.id === props.id) ?? null);

const locale = intlLocale();
const moment = dateFormat({ dateStyle: 'medium', timeStyle: 'short' });
const money = (cents) => formatPrice(cents, locale);

const actions = computed(() => (order.value ? actionsFor(order.value) : []));
const address = computed(() => addressLines(order.value, countryName(order.value.country, locale)));
const language = computed(() => LANGUAGES.find((known) => known.value === order.value.locale)?.label ?? order.value.locale);
const dates = computed(() => [
    ['placed', order.value.placedAt],
    ['paid', order.value.paidAt],
    ['shipped', order.value.shippedAt],
    ['cancelled', order.value.cancelledAt],
].filter(([, value]) => value !== null));

async function copyAddress() {
    try {
        await navigator.clipboard.writeText(address.value.join('\n'));
        toast.success(t('admin.order.address.copied'));
    } catch {
        toast.error(t('admin.order.address.copyFailed'));
    }
}
</script>

<template>
    <div ref="root" class="order-page" data-test="order-page">
        <PageHeader v-if="order" wrapping :title="order.reference" :subtitle="actions.includes('checkPayment') ? t('admin.order.checkPayment.hint') : null">
            <template #back><RouterLink :to="{ name: 'orders' }"><ArrowLeft size="0.875rem" aria-hidden="true" />{{ t('admin.order.back') }}</RouterLink></template>
            <template #badges>
                <OrderStatusBadge :status="order.status" data-test="order-status" />
                <StatusBadge v-if="order.test" :icon="FlaskConical" data-test="order-test">{{ t('admin.orders.test') }}</StatusBadge>
            </template>
            <template v-if="actions.length" #default><OrderActions :order="order" /></template>
        </PageHeader>
        <RouterLink v-else class="order-page__back" :to="{ name: 'orders' }"><ArrowLeft size="0.875rem" aria-hidden="true" />{{ t('admin.order.back') }}</RouterLink>

        <EmptyState v-if="failed && !order" :icon="CircleAlert" :title="t('admin.order.loadFailed')" :hint="t('common.error')" data-test="order-failed">
            <BaseButton variant="secondary" @click="retry">{{ t('admin.retry') }}</BaseButton>
        </EmptyState>

        <p v-else-if="!loaded && !order" class="order-page__hint" role="status">{{ t('admin.orders.loading') }}</p>

        <EmptyState v-else-if="!order" :icon="PackageX" :title="t('admin.order.notFound')" :hint="t('admin.order.notFoundHint')" data-test="order-not-found" />

        <div v-else class="order-page__grid">
            <div class="order-page__main">
                <BaseCard :title="t('admin.order.lines.title')" :count="order.units" data-test="order-lines">
                    <DataTable class="order-page__lines" fit :items="order.lines" :error="failed && !order" @retry="reload">
                        <template #head>
                            <tr role="row">
                                <th scope="col" role="columnheader">{{ t('admin.order.lines.goods') }}</th>
                                <th scope="col" role="columnheader" class="data-table__cell--number">{{ t('admin.order.lines.quantity') }}</th>
                                <th scope="col" role="columnheader" class="data-table__cell--number">{{ t('admin.order.lines.unitPrice') }}</th>
                                <th scope="col" role="columnheader" class="data-table__cell--number">{{ t('admin.order.lines.total') }}</th>
                            </tr>
                        </template>
                        <template #default="{ rows }">
                            <tr v-for="line in rows" :key="line.sku" role="row" data-test="order-line">
                                <td role="cell" class="data-table__cell--wrap">
                                    <span class="order-page__name">{{ line.name }}</span>
                                    <span class="order-page__meta">{{ [line.variant, line.sku].filter(Boolean).join(' · ') }}</span>
                                </td>
                                <td role="cell" class="data-table__cell--number">{{ line.quantity }}</td>
                                <td role="cell" class="data-table__cell--number">{{ money(line.unitPrice) }}</td>
                                <td role="cell" class="data-table__cell--number">{{ money(line.lineTotal) }}</td>
                            </tr>
                        </template>
                    </DataTable>
                </BaseCard>

                <BaseCard :title="t('admin.order.dates.title')" data-test="order-history">
                    <FactList>
                        <div v-for="[name, value] in dates" :key="name"><dt>{{ t(`admin.order.dates.${name}`) }}</dt><dd>{{ moment.format(new Date(value)) }}</dd></div>
                        <div v-if="order.transactionCode"><dt>{{ t('admin.order.dates.transaction') }}</dt><dd>{{ order.transactionCode }}</dd></div>
                        <div v-if="order.trackingNumber"><dt>{{ t('admin.order.dates.tracking') }}</dt><dd data-test="order-tracking">{{ order.trackingNumber }}</dd></div>
                    </FactList>
                    <a class="order-page__customer-page" :href="order.statusUrl" target="_blank" rel="noopener" data-test="order-status-link"><ExternalLink size="0.9rem" aria-hidden="true" />{{ t('admin.order.customerPage') }}</a>
                </BaseCard>
            </div>

            <aside class="order-page__side">
                <BaseCard data-test="order-summary">
                    <FactList>
                        <div><dt>{{ t('admin.order.lines.goods') }}</dt><dd class="tabular">{{ money(order.goods) }}</dd></div>
                        <div><dt>{{ t('admin.order.lines.shipping') }}</dt><dd class="tabular">{{ money(order.shipping) }}</dd></div>
                        <div class="order-page__total"><dt>{{ t('admin.order.lines.total') }}</dt><dd class="tabular" data-test="order-total">{{ money(order.total) }}</dd></div>
                    </FactList>
                </BaseCard>

                <BaseCard :title="t('admin.order.address.title')" data-test="order-address">
                    <address class="order-page__address"><span v-for="(line, index) in address" :key="index">{{ line }}</span></address>
                    <BaseButton class="order-page__copy" variant="secondary" data-test="order-copy-address" @click="copyAddress"><Copy size="1rem" aria-hidden="true" />{{ t('admin.order.address.copy') }}</BaseButton>
                </BaseCard>

                <BaseCard :title="t('admin.order.contact.title')" data-test="order-contact">
                    <FactList>
                        <div><dt>{{ t('admin.order.contact.email') }}</dt><dd><a :href="mailtoOf(order.email)">{{ order.email }}</a></dd></div>
                        <div v-if="order.phone"><dt>{{ t('admin.order.contact.phone') }}</dt><dd><a :href="`tel:${order.phone.replace(/[^\d+]/g, '')}`">{{ order.phone }}</a></dd></div>
                        <div><dt>{{ t('admin.order.contact.language') }}</dt><dd>{{ language }}</dd></div>
                    </FactList>
                </BaseCard>
            </aside>
        </div>
    </div>
</template>

<style scoped>
.order-page { display: flex; flex-direction: column; gap: var(--space-5); }
.order-page__back { display: inline-flex; align-items: center; align-self: flex-start; gap: var(--space-1); color: var(--color-muted); font-size: var(--font-size-md); text-decoration: none; }
.order-page__back:hover { color: var(--color-ink); }
.order-page__hint { color: var(--color-muted); }

.order-page__grid { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: var(--space-4); align-items: start; }
.order-page__main, .order-page__side { display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }

.order-page__address { display: flex; flex-direction: column; font-style: normal; overflow-wrap: anywhere; }
.order-page__copy { margin-top: var(--space-3); }
.order-page__total { padding-top: var(--space-2); border-top: 0.0625rem solid var(--color-border); font-size: var(--font-size-lg); font-weight: 600; }
.order-page__total dt { color: var(--color-ink); }

.order-page__lines :deep(td) { padding-block: var(--space-2); }
.order-page__name { display: block; font-weight: 600; }
.order-page__meta { display: block; color: var(--color-muted); }

.order-page__customer-page { display: inline-flex; align-items: center; gap: var(--space-1); margin-top: var(--space-4); color: var(--color-accent-strong); font-size: var(--font-size-md); }

@media (width < 64rem) {
    .order-page__grid { grid-template-columns: minmax(0, 1fr); }
}

@media (width < 40rem) {
    .order-page__lines :deep(table),
    .order-page__lines :deep(thead),
    .order-page__lines :deep(tbody) { display: block; }

    .order-page__lines :deep(tr) { display: grid; grid-template-columns: minmax(0, 0.6fr) minmax(0, 1fr) minmax(0, 1.4fr); padding-inline: var(--space-4); border-bottom: 0.0625rem solid var(--color-border); }
    .order-page__lines.data-table :deep(tr > *) { height: auto; padding: var(--space-1) var(--space-2); border-bottom: none; white-space: normal; }
    .order-page__lines.data-table :deep(tr > :first-child) { grid-column: 1 / -1; }
}
</style>
