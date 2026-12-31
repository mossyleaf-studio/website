<script setup lang="ts">
import { computed, reactive, ref, watch, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import '@fontsource/huninn/latin-ext-400.css';
import '@fontsource/huninn/latin-400.css';
import '@fontsource-variable/quicksand/wght.css';
import BaseButton from '../../../ui/BaseButton.vue';
import BaseCard from '../../../ui/BaseCard.vue';
import FormSection from '../../../ui/FormSection.vue';
import FormField from '../../../ui/FormField.vue';
import { useSavedTick } from '../../../composables/useSavedTick.ts';
import { useFormDirty } from '../../../../application/useFormDirty.ts';
import { useToast } from '../../../../application/useToast.ts';
import { googleStylesheet } from '../../../../domain/fonts.ts';
import { usePreview } from '../../../../application/usePublication.ts';
import { useTexts } from '../../../../application/useTexts.ts';
import type { Texts, Typeface } from '../../../../domain/contentTypes.ts';

const props = defineProps<{ values: Texts }>();

const { t } = useI18n();
const { shop: href } = usePreview();
const toast = useToast();
const { chooseFont, fontFamilies, loadFontFamilies } = useTexts();

type Role = 'heading' | 'body';

const ROLES = {
    heading: { source: 'headingFont', site: 'Quicksand Variable', siteWeight: 300, weight: 700 },
    body: { source: 'bodyFont', site: 'Huninn', siteWeight: 400, weight: 400 },
} as const;
const NAMES: Role[] = ['heading', 'body'];

const form = reactive<Record<Role, string>>({ heading: '', body: '' });
const saving = ref(false);
const { ticked, tick, untick } = useSavedTick();

loadFontFamilies().catch(() => undefined);

const saved = (role: Role) => props.values[ROLES[role].source]?.family ?? '';

function reset() {
    NAMES.forEach((role) => { form[role] = saved(role); });
}

NAMES.forEach((role) => {
    watch(() => saved(role), (family) => { form[role] = family; }, { immediate: true });
});

const changedRoles = computed(() => NAMES.filter((role) => form[role].trim() !== saved(role)));
useFormDirty(() => changedRoles.value.length > 0);

type Sample = Omit<Typeface, 'stylesheet'> & { stylesheet: string | null };

function sampleOf(role: Role): Sample {
    const settings = ROLES[role];
    const family = form[role].trim();
    const current = props.values[settings.source];
    if (family === '') return { family: settings.site, weight: settings.siteWeight, stylesheet: null };
    if (current?.family === family) return current;
    return { family, weight: settings.weight, stylesheet: googleStylesheet(family) };
}

const samples = computed(() => ({ heading: sampleOf('heading'), body: sampleOf('body') }));

watchEffect(() => {
    Object.values(samples.value).forEach(({ stylesheet }) => {
        if (!stylesheet || document.head.querySelector(`link[href="${CSS.escape(stylesheet)}"]`)) return;
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = stylesheet;
        document.head.append(link);
    });
});

const sampleStyle = (role: Role) => ({ fontFamily: `'${samples.value[role].family}', cursive`, fontWeight: samples.value[role].weight });

async function submit() {
    saving.value = true;
    untick();
    let done = true;
    for (const [role, family] of changedRoles.value.map((changed) => [changed, form[changed].trim()] as const)) {
        done = await toast.attempt(() => chooseFont(role, family));
        if (!done) break;
    }
    if (done) {
        tick();
        toast.success(t('admin.saved'));
    }
    saving.value = false;
}
</script>

<template>
    <form data-test="section-fonts" @submit.prevent="submit">
        <BaseCard>
            <FormSection :title="t('admin.texts.fonts.title')" :level="2">
                <template #aside>
                    <p class="font-section__hint">
                        {{ t('admin.texts.fonts.hint') }}
                        <a href="https://fonts.google.com/" target="_blank" rel="noopener">{{ t('admin.texts.fonts.browse') }}</a>
                    </p>
                    <a v-if="href" class="font-section__preview" :href="href" target="_blank" rel="noopener">{{ t('admin.texts.seeShop') }}</a>
                </template>
                <div class="font-section__fields">
                    <FormField v-for="(settings, role) in ROLES" :key="role" :label="t(`admin.texts.fonts.${role}`)" :hint="t('admin.texts.fonts.empty', { font: settings.site })">
                        <input v-model="form[role]" type="text" :name="role" list="google-font-families" :placeholder="settings.site" autocomplete="off" spellcheck="false" />
                    </FormField>
                </div>
                <datalist id="google-font-families">
                    <option v-for="family in fontFamilies" :key="family" :value="family" />
                </datalist>
                <div class="font-section__sample" role="figure" :aria-label="t('admin.texts.fonts.sample')">
                    <p class="font-section__sample-heading" :style="sampleStyle('heading')">{{ values.studioName }}</p>
                    <p class="font-section__sample-body" :style="sampleStyle('body')">{{ values.intro }}</p>
                </div>
                <div class="font-section__actions">
                    <BaseButton v-if="changedRoles.length" variant="ghost" @click="reset">{{ t('common.cancel') }}</BaseButton>
                    <BaseButton type="submit" :loading="saving" :saved="Boolean(ticked)" :disabled="!changedRoles.length">{{ t('common.save') }}</BaseButton>
                </div>
            </FormSection>
        </BaseCard>
    </form>
</template>

<style scoped>
.font-section__preview { color: var(--color-muted); font-size: var(--font-size-md); }
.font-section__hint { max-width: 48rem; color: var(--color-muted); font-size: var(--font-size-md); }

.font-section__fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 20rem)); gap: var(--space-4); }

.font-section__sample {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4) var(--space-5);
    border: 0.0625rem dashed var(--color-border-strong);
    border-radius: var(--radius);
    background: var(--shop-paper);
    color: var(--shop-ink);
}

.font-section__sample-heading { overflow-wrap: anywhere; font-size: 2.2rem; line-height: 1.1; }
.font-section__sample-body { font-size: 1.1875rem; line-height: 1.6; }
.font-section__actions { display: flex; justify-content: flex-end; gap: var(--space-2); }
</style>
