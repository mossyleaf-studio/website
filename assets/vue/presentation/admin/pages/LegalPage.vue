<script setup lang="ts">
import { describeError } from '../../../application/describeError.ts';
import { CircleAlert, ExternalLink, EyeOff } from '@lucide/vue';
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import FormSection from '../../ui/FormSection.vue';
import LocalizedField from '../../ui/LocalizedField.vue';
import PageHeader from '../../ui/PageHeader.vue';
import StatusBadge from '../../ui/StatusBadge.vue';
import { ApiError } from '../../../domain/apiError.ts';
import { keepTyped } from '../../../domain/keepTyped.ts';
import { useFormDirty } from '../../../application/useFormDirty.ts';
import { useSavedTick } from '../../composables/useSavedTick.ts';
import { useToast } from '../../../application/useToast.ts';
import { dateFormat } from '../../../i18n/locale.ts';
import { LIMITS } from '../../../domain/limits.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { useLegalPages } from '../../../application/useLegalPages.ts';
import type { LegalPage } from '../../../domain/contentTypes.ts';

const { t, locale } = useI18n();
const toast = useToast();
const { legalPages, load, save } = useLegalPages();

const current = ref('');
const drafts = reactive<Partial<Record<string, Record<'en' | 'fr', string>>>>({});
const errors = ref<Partial<Record<'text' | 'textFr', string>>>({});
const saving = ref<string | null>(null);
const { ticked, tick, untick } = useSavedTick();

const page = computed(() => legalPages.value.find((candidate) => candidate.kind === current.value));
const empty = computed(() => page.value?.text.trim() === '' && page.value.textFr.trim() === '');
const draft = computed({
    get: () => drafts[current.value],
    set: (value) => { drafts[current.value] = value; },
});
const previewLocale = computed(() => (locale.value === 'fr' ? 'fr' : 'en'));

function select(kind: string) {
    current.value = kind;
    errors.value = {};
    const chosen = legalPages.value.find((candidate) => candidate.kind === kind);
    drafts[kind] ??= { en: chosen?.text ?? '', fr: chosen?.textFr ?? '' };
}

const edited = ({ kind, text, textFr }: LegalPage) => drafts[kind]?.en !== text || drafts[kind].fr !== textFr;

useFormDirty(() => legalPages.value.some((candidate) => Boolean(drafts[candidate.kind]) && edited(candidate)));

const { failed, loading, fetch } = useLoad(load);

watch(legalPages, (pages, previous) => {
    for (const { kind, text, textFr } of pages) {
        const before = previous?.find((candidate) => candidate.kind === kind);
        if (kind !== saving.value && drafts[kind] && !(before && edited(before))) drafts[kind] = { en: text, fr: textFr };
    }
    if (pages[0] && !current.value) select(pages[0].kind);
}, { immediate: true });

function changedOn(value: string) {
    return dateFormat({ dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

async function submit() {
    const kind = current.value;
    const sent = draft.value;
    if (!sent) return;
    saving.value = kind;
    errors.value = {};
    untick();
    try {
        const stored = await save(kind, { text: sent.en, textFr: sent.fr });
        drafts[kind] = keepTyped(drafts[kind] ?? sent, sent, { en: stored.text, fr: stored.textFr });
        tick(kind);
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) {
            errors.value = error.fieldErrors;
        } else {
            toast.error(describeError(error));
        }
    } finally {
        saving.value = null;
    }
}
</script>

<template>
    <div class="legal-page">
        <PageHeader :title="t('admin.legal.title')" :subtitle="t('admin.legal.summary')" :help="t('admin.legal.subtitle')" />

        <BaseCard v-if="failed && !legalPages.length">
            <EmptyState :icon="CircleAlert" :title="t('admin.legal.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>
        </BaseCard>

        <BaseCard v-else class="legal-page__card">
            <div class="legal-page__tabs" role="group" :aria-label="t('admin.legal.pages')">
                <button
                    v-for="item in legalPages"
                    :key="item.kind"
                    type="button"
                    :class="['legal-page__tab', { 'legal-page__tab--current': item.kind === current }]"
                    :aria-pressed="item.kind === current ? 'true' : 'false'"
                    :data-test="`legal-tab-${item.kind}`"
                    @click="select(item.kind)"
                >{{ t(`admin.legal.kinds.${item.kind}`) }}</button>
            </div>

            <form v-if="page && draft" data-test="legal-form" @submit.prevent="submit">
                <FormSection :title="t(`admin.legal.kinds.${current}`)" :level="2">
                    <template #aside>
                        <StatusBadge v-if="empty" tone="warning" :icon="EyeOff" data-test="legal-hidden">{{ t('admin.legal.hidden') }}</StatusBadge>
                        <p class="legal-page__changed">{{ page.updatedAt ? t('admin.legal.changed', { when: changedOn(page.updatedAt) }) : t('admin.legal.neverChanged') }}</p>
                        <a class="legal-page__preview" :href="page.preview[previewLocale]" target="_blank" rel="noopener" data-test="legal-preview">
                            <ExternalLink size="0.9rem" aria-hidden="true" />{{ t('admin.legal.preview') }}
                        </a>
                    </template>
                    <LocalizedField
                        v-model="draft"
                        :label="t(`admin.legal.kinds.${current}`)"
                        name="text"
                        :max="LIMITS.legalText"
                        :rows="18"
                        markdown
                        :errors="{ en: errors.text, fr: errors.textFr }"
                    />
                    <div class="actions-row">
                        <BaseButton type="submit" :loading="saving !== null" :saved="ticked === current">{{ t('common.save') }}</BaseButton>
                    </div>
                </FormSection>
            </form>
        </BaseCard>
    </div>
</template>

<style scoped>
.legal-page { display: flex; flex-direction: column; gap: var(--space-5); }
.legal-page__card { display: flex; flex-direction: column; gap: var(--space-5); }
.legal-page__tabs { display: flex; flex-wrap: wrap; gap: var(--space-2); }

.legal-page__tab {
    padding: var(--space-2) var(--space-3);
    border: 0.0625rem solid var(--color-border-strong);
    border-radius: var(--radius);
    background: var(--color-surface);
    color: var(--color-muted);
    font-size: var(--font-size-md);
    font-weight: 600;
    cursor: pointer;
}

.legal-page__tab--current { border-color: var(--color-accent); color: var(--color-accent-strong); background: var(--color-accent-soft); }
.legal-page__changed { color: var(--color-muted); font-size: var(--font-size-sm); }
.legal-page__preview { display: inline-flex; align-items: center; gap: var(--space-1); color: var(--color-muted); font-size: var(--font-size-md); }
</style>
