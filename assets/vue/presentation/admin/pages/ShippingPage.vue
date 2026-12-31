<script setup>
import { describeError } from '../../../application/describeError.ts';
import { CircleAlert } from '@lucide/vue';
import { reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import FormSection from '../../ui/FormSection.vue';
import BaseMoneyField from '../../ui/BaseMoneyField.vue';
import BaseSwitch from '../../ui/BaseSwitch.vue';
import FormField from '../../ui/FormField.vue';
import PageHeader from '../../ui/PageHeader.vue';
import { ApiError } from '../../../domain/apiError.ts';
import { useFormDirty } from '../../../application/useFormDirty.ts';
import { useSavedTick } from '../../composables/useSavedTick.ts';
import { useToast } from '../../../application/useToast.ts';
import { LIMITS } from '../../../domain/limits.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { useShippingZones } from '../../../application/useShippingZones.ts';

const { t } = useI18n();
const toast = useToast();
const { shippingZones, load, save } = useShippingZones();

const drafts = reactive({});
const errors = reactive({});
const malformed = reactive({});
const saving = ref(null);

const { failed, loading, fetch } = useLoad(load);

const edited = ({ code, price, freeFrom, enabled }) => (drafts[code].price ?? 0) !== price || drafts[code].freeFrom !== freeFrom || drafts[code].enabled !== enabled
    || malformed[code].price || malformed[code].freeFrom;

watch(shippingZones, (zones, previous) => {
    for (const { code, price, freeFrom, enabled } of zones) {
        if (drafts[code] && edited(previous.find((zone) => zone.code === code))) continue;
        errors[code] ??= {};
        malformed[code] ??= { price: false, freeFrom: false };
        drafts[code] = { price, freeFrom, enabled };
    }
}, { immediate: true });

const { ticked, tick, untick } = useSavedTick();

useFormDirty(() => shippingZones.value.some((zone) => Boolean(drafts[zone.code]) && edited(zone)));

async function submit(code) {
    if (malformed[code].price || malformed[code].freeFrom) {
        return;
    }
    saving.value = code;
    errors[code] = {};
    untick();
    try {
        await save(code, { ...drafts[code], price: drafts[code].price ?? 0 });
        tick(code);
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) {
            errors[code] = error.fieldErrors;
        } else {
            toast.error(describeError(error));
        }
    } finally {
        saving.value = null;
    }
}

const amountError = (code, field) => (malformed[code][field] ? t('admin.shipping.invalidAmount') : errors[code][field]);
</script>

<template>
    <div class="shipping-page">
        <PageHeader :title="t('admin.shipping.title')" :subtitle="t('admin.shipping.subtitle')" />
        <p class="shipping-page__hint" data-test="shipping-hint">{{ t('admin.shipping.hint') }}</p>

        <BaseCard v-if="failed && !shippingZones.length">
            <EmptyState :icon="CircleAlert" :title="t('admin.shipping.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>
        </BaseCard>

        <ul v-else class="shipping-page__zones">
            <li v-for="zone in shippingZones" :key="zone.code">
                <form v-if="drafts[zone.code]" :data-test="`zone-${zone.code}`" @submit.prevent="submit(zone.code)">
                    <BaseCard>
                        <FormSection :title="t(`admin.shipping.zones.${zone.code}`)" :description="t(`admin.shipping.covers.${zone.code}`)" :level="2">
                            <template #aside>
                                <div class="shipping-zone__switch">
                                    <p class="shipping-zone__state" aria-hidden="true">{{ drafts[zone.code].enabled ? t('admin.shipping.on') : t('admin.shipping.off') }}</p>
                                    <BaseSwitch v-model="drafts[zone.code].enabled" :label="t('admin.shipping.enabled', { zone: t(`admin.shipping.zones.${zone.code}`) })" :data-test="`zone-${zone.code}-enabled`" />
                                </div>
                            </template>
                            <div class="shipping-zone__fields">
                                <FormField :label="t('admin.shipping.price')" :error="amountError(zone.code, 'price')">
                                    <BaseMoneyField v-model="drafts[zone.code].price" v-model:invalid="malformed[zone.code].price" :max="LIMITS.shippingAmount" name="price" :data-test="`zone-${zone.code}-price`" />
                                </FormField>
                                <FormField v-slot="{ describedBy }" :label="t('admin.shipping.freeFrom')" :hint="t('admin.shipping.freeFromHint')" :error="amountError(zone.code, 'freeFrom')">
                                    <BaseMoneyField v-model="drafts[zone.code].freeFrom" v-model:invalid="malformed[zone.code].freeFrom" :max="LIMITS.shippingAmount" :aria-describedby="describedBy" name="freeFrom" :data-test="`zone-${zone.code}-free-from`" />
                                </FormField>
                            </div>
                            <div class="actions-row">
                                <BaseButton type="submit" :loading="saving === zone.code" :saved="ticked === zone.code" :data-test="`zone-${zone.code}-save`">{{ t('admin.shipping.save', { zone: t(`admin.shipping.zones.${zone.code}`) }) }}</BaseButton>
                            </div>
                        </FormSection>
                    </BaseCard>
                </form>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.shipping-page { display: flex; flex-direction: column; gap: var(--space-5); }
.shipping-page__hint { color: var(--color-muted); }
.shipping-page__hint { max-width: 48rem; }
.shipping-page__zones { display: flex; flex-direction: column; gap: var(--space-4); margin: 0; padding: 0; list-style: none; }
.shipping-zone__switch { display: flex; align-items: center; gap: var(--space-2); flex-shrink: 0; }
.shipping-zone__state { color: var(--color-muted); font-size: var(--font-size-sm); }
.shipping-zone__fields { display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--space-4); }
.shipping-zone__fields > * { flex: 0 1 14rem; }
</style>
