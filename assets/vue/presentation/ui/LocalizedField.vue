<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import { useI18n } from 'vue-i18n';
import FieldError from './FieldError.vue';
import FormField from './FormField.vue';

type Language = 'fr' | 'en';

const props = withDefaults(defineProps<{
    label: string;
    name: string;
    max: number;
    rows?: number | null | undefined;
    markdown?: boolean | undefined;
    hint?: string | null | undefined;
    required?: boolean | undefined;
    ownDefault?: boolean | undefined;
    errors?: Partial<Record<Language, string | null | undefined>> | undefined;
}>(), { rows: null, markdown: false, hint: null, required: false, ownDefault: false, errors: () => ({}) });

const model = defineModel<Record<Language, string>>({ required: true });

const RichTextField = defineAsyncComponent(() => import('./RichTextField.vue'));

const { t } = useI18n();

const SIDES: { language: Language; other: Language; name: string }[] = [
    { language: 'fr', other: 'en', name: `${props.name}Fr` },
    { language: 'en', other: 'fr', name: props.name },
];

function mandatory(side: { language: Language }) {
    return props.required && side.language === 'en';
}

function missing(side: { language: Language; other: Language }) {
    return !mandatory(side) && !(props.ownDefault && side.language === 'en') && model.value[side.language].trim() === '' && model.value[side.other].trim() !== '';
}

function typed(language: Language, { target }: Event) {
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) model.value = { ...model.value, [language]: target.value };
}
</script>

<template>
    <FormField v-slot="{ describedBy }" class="localized-field" :label="label" :hint="hint" as="div">
        <div class="localized-field__sides">
            <component
                :is="markdown ? 'div' : 'label'"
                v-for="side in SIDES"
                :key="side.language"
                :class="['localized-field__side', { 'localized-field__side--missing': missing(side), 'localized-field__side--invalid': errors[side.language] }]"
            >
                <span class="localized-field__caption">
                    <span>{{ t(`admin.localized.${side.language}`) }}</span>
                    <span :class="['localized-field__count', 'tabular', { 'localized-field__count--over': model[side.language].length > max }]">
                        {{ t('admin.count', { count: model[side.language].length, max }) }}<template v-if="model[side.language].length > max"> · {{ t('admin.richText.tooLong') }}</template>
                    </span>
                </span>
                <RichTextField
                    v-if="markdown"
                    :model-value="model[side.language]"
                    :label="t('admin.localized.name', { label, language: t(`admin.localized.${side.language}`) })"
                    :name="side.name"
                    :lang="side.language"
                    :rows="rows ?? 6"
                    :required="mandatory(side)"
                    :invalid="Boolean(errors[side.language])"
                    :described-by="describedBy"
                    @update:model-value="model = { ...model, [side.language]: $event }"
                />
                <component
                    :is="rows ? 'textarea' : 'input'"
                    v-else
                    class="control"
                    :type="rows ? undefined : 'text'"
                    :rows="rows ?? undefined"
                    :name="side.name"
                    :lang="side.language"
                    :maxlength="max"
                    :required="mandatory(side)"
                    :aria-label="t('admin.localized.name', { label, language: t(`admin.localized.${side.language}`) })"
                    :aria-describedby="describedBy ?? undefined"
                    :value="model[side.language]"
                    @input="typed(side.language, $event)"
                />
                <FieldError v-if="errors[side.language]">{{ errors[side.language] }}</FieldError>
                <span v-else-if="missing(side)" class="localized-field__missing" data-test="missing-translation">{{ t(`admin.localized.missing.${side.language}`) }}</span>
            </component>
        </div>
    </FormField>
</template>

<style scoped>
.localized-field { container-type: inline-size; }
.localized-field__sides { display: grid; gap: var(--space-3); }
.localized-field__side { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.localized-field__caption { display: flex; align-items: baseline; justify-content: space-between; gap: var(--space-2); color: var(--color-muted); font-size: var(--font-size-sm); }
.localized-field__count { color: var(--color-subtle); font-size: var(--font-size-xs); }
.localized-field__count--over { color: var(--color-danger); }
.localized-field__missing { color: var(--color-muted); font-size: var(--font-size-sm); }
.localized-field__side--missing :is(.control, .rich-text) { border-style: dashed; }
.localized-field__side--invalid .control { border-color: var(--color-danger); }
.localized-field textarea.control { resize: vertical; }

@container (min-width: 40rem) {
    .localized-field__sides { grid-template-columns: 1fr 1fr; }
}
</style>
