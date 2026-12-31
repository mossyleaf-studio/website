<script setup lang="ts">
import { describeError } from '../../../../application/describeError.ts';
import { computed, defineAsyncComponent, nextTick, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../../ui/BaseButton.vue';
import BaseCard from '../../../ui/BaseCard.vue';
import FormSection from '../../../ui/FormSection.vue';
import FormField from '../../../ui/FormField.vue';
import LocalizedField from '../../../ui/LocalizedField.vue';
import { ApiError } from '../../../../domain/apiError.ts';
import { keepTyped } from '../../../../domain/keepTyped.ts';
import { useSavedTick } from '../../../composables/useSavedTick.ts';
import { useFormDirty } from '../../../../application/useFormDirty.ts';
import { useToast } from '../../../../application/useToast.ts';
import { useTexts } from '../../../../application/useTexts.ts';
import type { Texts } from '../../../../domain/contentTypes.ts';
import type { TextField, TextSectionData } from '../../textSection.ts';

const props = withDefaults(defineProps<TextSectionData & { values: Texts }>(), { preview: null });

const RichTextField = defineAsyncComponent(() => import('../../../ui/RichTextField.vue'));

const { t } = useI18n();
const toast = useToast();
const { save } = useTexts();

type Pair = Record<'en' | 'fr', string>;

const form = reactive<Partial<Record<string, string | Pair>>>({});
const errors = ref<Partial<Record<string, string>>>({});
const saving = ref(false);
const { ticked, tick, untick } = useSavedTick();

function stored(field: TextField) {
    return field.localized ? { en: props.values[field.source], fr: props.values[`${field.source}Fr`] } : props.values[field.source];
}

function textOf(name: string) {
    const value = form[name];
    return typeof value === 'string' ? value : '';
}

function textModel(name: string) {
    return reactive({ value: computed({ get: () => textOf(name), set: (value: string) => { form[name] = value; } }) });
}

function pairOf(name: string) {
    const value = form[name];
    return typeof value === 'object' ? value : { en: '', fr: '' };
}

function storedForm() {
    return Object.fromEntries(props.fields.map((field) => [field.name, stored(field)]));
}

function reset() {
    Object.assign(form, storedForm());
}

const saved = computed(() => JSON.stringify(props.fields.map(stored)));

watch(saved, () => {
    if (!saving.value) reset();
}, { immediate: true });

const changed = computed(() => JSON.stringify(props.fields.map((field) => form[field.name])) !== saved.value);
useFormDirty(() => changed.value);

function payload() {
    return Object.fromEntries(props.fields.flatMap((field) => (field.localized
        ? [[field.name, pairOf(field.name).en], [`${field.name}Fr`, pairOf(field.name).fr]]
        : [[field.name, textOf(field.name)]])));
}

async function submit() {
    saving.value = true;
    errors.value = {};
    untick();
    try {
        const sent = { ...form };
        await save(props.section, payload());
        await nextTick();
        Object.assign(form, keepTyped(form, sent, storedForm()));
        tick();
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) {
            errors.value = error.fieldErrors;
        } else {
            toast.error(describeError(error));
        }
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <form :data-test="`section-${section}`" @submit.prevent="submit">
        <BaseCard>
            <FormSection :title="title" :level="2">
                <template #aside>
                    <a v-if="preview" class="text-section__preview" :href="preview.href" target="_blank" rel="noopener">{{ preview.label }}</a>
                </template>
                <template v-for="field in fields" :key="field.name">
                    <LocalizedField
                        v-if="field.localized"
                        :model-value="pairOf(field.name)"
                        :label="field.label"
                        :name="field.name"
                        :max="field.max"
                        :rows="field.rows"
                        :markdown="field.markdown"
                        :hint="field.hint"
                        :required="!field.optional"
                        :own-default="field.ownDefault"
                        :errors="{ en: errors[field.name], fr: errors[`${field.name}Fr`] }"
                        @update:model-value="(value) => { form[field.name] = value; }"
                    />
                    <FormField
                        v-else-if="field.markdown"
                        v-slot="{ describedBy }"
                        as="div"
                        class="text-section__single"
                        :label="field.label"
                        :error="errors[field.name]"
                        :hint="[field.hint, t('admin.count', { count: textOf(field.name).length, max: field.max }), textOf(field.name).length > field.max ? t('admin.richText.tooLong') : null].filter(Boolean).join(' · ')"
                    >
                        <RichTextField :model-value="textOf(field.name)" @update:model-value="(value) => { form[field.name] = value; }" :label="field.label" :name="field.name" :rows="field.rows" :invalid="Boolean(errors[field.name])" :described-by="describedBy" />
                    </FormField>
                    <FormField
                        v-else
                        class="text-section__single"
                        :label="field.label"
                        :error="errors[field.name]"
                        :hint="[field.hint, t('admin.count', { count: textOf(field.name).length, max: field.max })].filter(Boolean).join(' · ')"
                    >
                        <template v-for="(text, at) in [textModel(field.name)]" :key="at">
                            <textarea v-if="field.rows" v-model="text.value" :rows="field.rows" :maxlength="field.max" :name="field.name" />
                            <input v-else v-model="text.value" type="text" :maxlength="field.max" :name="field.name" />
                        </template>
                    </FormField>
                </template>
                <div class="text-section__actions">
                    <BaseButton v-if="changed" variant="ghost" @click="reset">{{ t('common.cancel') }}</BaseButton>
                    <BaseButton type="submit" :loading="saving" :saved="Boolean(ticked)" :disabled="!changed">{{ t('common.save') }}</BaseButton>
                </div>
            </FormSection>
        </BaseCard>
    </form>
</template>

<style scoped>
.text-section__preview { color: var(--color-muted); font-size: var(--font-size-md); }
.text-section__single { max-width: 40rem; }
.text-section__actions { display: flex; justify-content: flex-end; gap: var(--space-2); }
</style>
