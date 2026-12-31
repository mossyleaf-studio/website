<script setup lang="ts">
import { describeError } from '../../../application/describeError.ts';
import { ArrowLeft, CircleAlert, ExternalLink, PackageX } from '@lucide/vue';
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import BaseSwitch from '../../ui/BaseSwitch.vue';
import EmptyState from '../../ui/EmptyState.vue';
import FactList from '../../ui/FactList.vue';
import FormField from '../../ui/FormField.vue';
import FormSection from '../../ui/FormSection.vue';
import LocalizedField from '../../ui/LocalizedField.vue';
import PageHeader from '../../ui/PageHeader.vue';
import StatusBadge from '../../ui/StatusBadge.vue';
import { ApiError } from '../../../domain/apiError.ts';
import { keepTyped } from '../../../domain/keepTyped.ts';
import { useSavedTick } from '../../composables/useSavedTick.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { useFormDirty } from '../../../application/useFormDirty.ts';
import { useToast } from '../../../application/useToast.ts';
import { intlLocale } from '../../../i18n/locale.ts';
import ProductPhotos from '../components/products/ProductPhotos.vue';
import { LIMITS } from '../../../domain/limits.ts';
import { formatPrice } from '../../../i18n/money.ts';
import { pickState } from '../../../domain/products.ts';
import { useProducts } from '../../../application/useProducts.ts';
import type { Product } from '../../../domain/catalogueTypes.ts';

const props = defineProps<{ id: string }>();

const { t, locale } = useI18n();
const previewLocale = computed(() => (locale.value === 'fr' ? 'fr' : 'en'));
const toast = useToast();
const route = useRoute();
const { products, load, describe, show, hide, pick, unpick } = useProducts();

const { loaded, failed, loading, fetch: fetchProducts } = useLoad(load);

const product = computed(() => products.value.find((candidate) => candidate.id === props.id) ?? null);

const form = reactive({ title: { en: '', fr: '' }, description: { en: '', fr: '' }, facts: { en: '', fr: '' }, slug: '' });
const errors = ref<Partial<Record<'title' | 'titleFr' | 'description' | 'descriptionFr' | 'facts' | 'factsFr' | 'slug', string | undefined>>>({});
const saving = ref(false);
const { ticked, tick, untick } = useSavedTick();

function snapshot(current: Product) {
    return { title: { en: current.title, fr: current.titleFr }, description: { en: current.description, fr: current.descriptionFr }, facts: { en: current.facts, fr: current.factsFr }, slug: current.slug };
}

function differs(current: Product) {
    return form.title.en !== current.title || form.title.fr !== current.titleFr
        || form.description.en !== current.description || form.description.fr !== current.descriptionFr
        || form.facts.en !== current.facts || form.facts.fr !== current.factsFr
        || form.slug !== current.slug;
}

watch(
    product,
    (current, previous) => {
        if (current && (previous?.id !== current.id || (!saving.value && !differs(previous)))) Object.assign(form, snapshot(current));
    },
    { immediate: true },
);

const changed = computed(() => product.value !== null && differs(product.value));

useFormDirty(() => changed.value);

const heading = computed(() => product.value?.title || product.value?.displayName || '');

async function submit() {
    saving.value = true;
    errors.value = {};
    untick();
    try {
        const sent = { ...form };
        await describe(props.id, { title: sent.title.en, titleFr: sent.title.fr, description: sent.description.en, descriptionFr: sent.description.fr, facts: sent.facts.en, factsFr: sent.facts.fr, slug: sent.slug });
        if (product.value) Object.assign(form, keepTyped(form, sent, snapshot(product.value)));
        tick(props.id);
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) errors.value = error.fieldErrors;
        else if (error instanceof ApiError && error.status === 422) errors.value = { slug: describeError(error) };
        else toast.error(describeError(error));
    } finally {
        saving.value = false;
    }
}

function toggle(visible: boolean) {
    void toast.attempt(() => (visible ? show(props.id) : hide(props.id)));
}

function togglePick(picked: boolean) {
    void toast.attempt(() => (picked ? pick(props.id) : unpick(props.id)));
}
</script>

<template>
    <div class="product-page" data-test="product-editor">
        <PageHeader v-if="product" :title="heading" :subtitle="product.reference">
            <template #back><RouterLink :to="{ name: 'products', query: route.query }"><ArrowLeft size="0.875rem" aria-hidden="true" />{{ t('admin.product.back') }}</RouterLink></template>
            <a v-if="product.preview" class="product-page__preview" :href="product.preview[previewLocale]" target="_blank" rel="noopener" data-test="product-preview">
                <ExternalLink size="0.9rem" aria-hidden="true" />{{ t('admin.product.preview') }}
            </a>
            <template v-if="product.retired" #badges><StatusBadge>{{ t('admin.products.retired') }}</StatusBadge></template>
        </PageHeader>
        <RouterLink v-else class="product-page__back" :to="{ name: 'products', query: route.query }"><ArrowLeft size="0.875rem" aria-hidden="true" />{{ t('admin.product.back') }}</RouterLink>

        <EmptyState v-if="failed && !product" :icon="CircleAlert" :title="t('admin.product.loadFailed')" :hint="t('common.error')" data-test="product-failed">
            <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetchProducts">{{ t('admin.retry') }}</BaseButton>
        </EmptyState>

        <EmptyState v-else-if="loaded && !product" :icon="PackageX" :title="t('admin.product.notFound')" :hint="t('admin.product.notFoundHint')" data-test="product-not-found" />

        <div v-else-if="product" class="product-page__grid">
            <div class="product-page__main">
                <BaseCard :title="t('admin.product.texts.title')">
                    <form class="product-page__form" data-test="product-form" @submit.prevent="submit">
                        <FormSection>
                            <LocalizedField
                                v-model="form.title"
                                :label="t('admin.product.texts.name')"
                                :hint="t('admin.product.texts.nameHint', { name: product.displayName })"
                                name="title"
                                :max="LIMITS.productTitle"
                                own-default
                                :errors="{ en: errors.title, fr: errors.titleFr }"
                            />
                        </FormSection>
                        <FormSection>
                            <LocalizedField
                                v-model="form.description"
                                :label="t('admin.product.texts.description')"
                                name="description"
                                :max="LIMITS.productDescription"
                                :rows="4"
                                markdown
                                :errors="{ en: errors.description, fr: errors.descriptionFr }"
                            />
                        </FormSection>
                        <FormSection>
                            <LocalizedField v-model="form.facts" :label="t('admin.product.texts.facts')" :hint="t('admin.product.texts.factsHint')" name="facts" :max="LIMITS.productFacts" :rows="4" :errors="{ en: errors.facts, fr: errors.factsFr }" />
                        </FormSection>
                        <FormSection>
                            <FormField class="product-page__slug" :label="t('admin.product.texts.slug')" :hint="t('admin.product.texts.slugHint')" :error="errors.slug">
                                <input v-model="form.slug" type="text" name="slug" :maxlength="LIMITS.productSlug" spellcheck="false" autocapitalize="none" data-test="product-slug" @input="errors.slug = undefined" />
                            </FormField>
                        </FormSection>
                        <div class="actions-row">
                            <BaseButton type="submit" :loading="saving" :saved="ticked === id" :disabled="!changed" data-test="product-save">{{ t('admin.product.texts.save') }}</BaseButton>
                        </div>
                    </form>
                </BaseCard>

                <ProductPhotos :product="product" />
            </div>

            <aside class="product-page__side">
                <BaseCard>
                    <div class="product-page__switch">
                        <div class="product-page__setting">
                            <span class="product-page__name">{{ t('admin.product.visibility.title') }}</span>
                            <p class="product-page__state">{{ product.visible ? t('admin.product.visibility.on') : t('admin.product.visibility.off') }}</p>
                        </div>
                        <BaseSwitch
                            :model-value="product.visible"
                            :label="t('admin.product.visibility.label')"
                            :disabled="product.retired && !product.visible"
                            data-test="product-visibility"
                            @update:model-value="toggle"
                        />
                    </div>
                    <div class="product-page__switch">
                        <div class="product-page__setting">
                            <span class="product-page__name">{{ t('admin.product.pick.title') }}</span>
                            <p class="product-page__state" data-test="product-pick-state">{{ t(`admin.product.pick.${pickState(product)}`) }}</p>
                        </div>
                        <BaseSwitch
                            :model-value="product.picked"
                            :label="t('admin.product.pick.label')"
                            :disabled="product.retired && !product.picked"
                            data-test="product-pick"
                            @update:model-value="togglePick"
                        />
                    </div>
                    <p v-if="product.retired" class="product-page__hint product-page__hint--after">{{ t('admin.products.retiredHint') }}</p>
                </BaseCard>

                <BaseCard :title="t('admin.product.mossytrunk.title')" data-test="product-mossytrunk">
                    <p class="product-page__hint product-page__hint--before">{{ t('admin.product.mossytrunk.hint') }}</p>
                    <FactList>
                        <div><dt>{{ t('admin.product.mossytrunk.reference') }}</dt><dd>{{ product.reference }}</dd></div>
                        <div><dt>{{ t('admin.product.mossytrunk.name') }}</dt><dd>{{ product.displayName }}</dd></div>
                        <div><dt>{{ t('admin.product.mossytrunk.category') }}</dt><dd>{{ product.category.name }}</dd></div>
                        <div><dt>{{ t('admin.product.mossytrunk.collection') }}</dt><dd data-test="product-collection">{{ product.collection?.name ?? t('admin.product.mossytrunk.noCollection') }}</dd></div>
                        <div><dt>{{ t('admin.product.mossytrunk.price') }}</dt><dd class="tabular" data-test="product-price">{{ formatPrice(product.price, intlLocale()) }}</dd></div>
                    </FactList>
                    <template v-if="product.variants.length">
                        <h3 class="subheading product-page__variants">{{ t('admin.product.mossytrunk.variants') }}</h3>
                        <FactList>
                            <div v-for="variant in product.variants" :key="variant.sku" data-test="product-variant">
                                <dt>{{ variant.name ?? t('admin.product.mossytrunk.noVariant') }} · {{ variant.sku }}</dt>
                                <dd class="tabular">{{ t('admin.product.mossytrunk.stock', { count: variant.stock }) }}</dd>
                            </div>
                        </FactList>
                    </template>
                </BaseCard>
            </aside>
        </div>
    </div>
</template>

<style scoped>
.product-page { display: flex; flex-direction: column; gap: var(--space-5); }
.product-page__back { display: inline-flex; align-items: center; align-self: flex-start; gap: var(--space-1); color: var(--color-muted); font-size: var(--font-size-md); text-decoration: none; }
.product-page__back:hover { color: var(--color-ink); }
.product-page__preview { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-muted); font-size: var(--font-size-md); }
.product-page__preview:hover { color: var(--color-ink); }

.product-page__grid { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: var(--space-4); align-items: start; }
.product-page__main, .product-page__side { display: flex; flex-direction: column; gap: var(--space-4); min-width: 0; }

.product-page__form { display: flex; flex-direction: column; gap: var(--space-4); }
.product-page__slug { max-width: 28rem; }
.product-page__hint { color: var(--color-muted); font-size: var(--font-size-md); }
.product-page__hint--before { margin-bottom: var(--space-3); }
.product-page__hint--after { margin-top: var(--space-3); }
.product-page__variants { margin: var(--space-4) 0 var(--space-2); }

.product-page__switch { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); }
.product-page__switch + .product-page__switch { margin-top: var(--space-4); }
.product-page__setting { min-width: 0; }
.product-page__name { font-weight: 600; font-size: var(--font-size-md); }
.product-page__state { color: var(--color-muted); font-size: var(--font-size-sm); line-height: 1.4; }

@media (width < 64rem) {
    .product-page__grid { grid-template-columns: minmax(0, 1fr); }
}
</style>
