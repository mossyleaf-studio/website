<script setup lang="ts">
import { describeError } from '../../../../application/describeError.ts';
import { RadioGroupItem, RadioGroupRoot } from 'reka-ui';
import { reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../../ui/BaseButton.vue';
import BaseModal from '../../../ui/BaseModal.vue';
import FormActions from '../../../ui/FormActions.vue';
import FormField from '../../../ui/FormField.vue';
import LocalizedField from '../../../ui/LocalizedField.vue';
import { ApiError } from '../../../../domain/apiError.ts';
import { useFormDirty } from '../../../../application/useFormDirty.ts';
import { useToast } from '../../../../application/useToast.ts';
import { LIMITS } from '../../../../domain/limits.ts';
import { useLinks } from '../../../../application/useLinks.ts';
import type { Link } from '../../../../domain/contentTypes.ts';

const props = withDefaults(defineProps<{ link?: Link | null }>(), { link: null });

const open = defineModel<boolean>('open', { required: true });

const TAPES = ['leaf', 'blossom'];

const { t } = useI18n();
const toast = useToast();
const links = useLinks();

const form = reactive({ title: { en: '', fr: '' }, description: { en: '', fr: '' }, url: 'https://', tape: 'leaf' });
const errors = ref<Partial<Record<'title' | 'titleFr' | 'description' | 'descriptionFr' | 'url' | 'tape', string>>>({});
const saving = ref(false);
const { dirty, settle } = useFormDirty(() => form);

watch(open, (isOpen) => {
    if (!isOpen) {
        settle();
        return;
    }
    errors.value = {};
    Object.assign(form, props.link
        ? { title: { en: props.link.title, fr: props.link.titleFr }, description: { en: props.link.description, fr: props.link.descriptionFr }, url: props.link.url, tape: props.link.tape }
        : { title: { en: '', fr: '' }, description: { en: '', fr: '' }, url: 'https://', tape: 'leaf' });
    settle();
});

function payload() {
    return { title: form.title.en, titleFr: form.title.fr, description: form.description.en, descriptionFr: form.description.fr, url: form.url, tape: form.tape };
}

async function submit() {
    saving.value = true;
    errors.value = {};
    try {
        if (props.link) {
            await links.edit(props.link.id, payload());
        } else {
            await links.create(payload());
        }
        open.value = false;
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) {
            errors.value = error.fieldErrors;
        } else {
            errors.value = { url: describeError(error) };
        }
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <BaseModal v-model:open="open" :dirty="dirty" :title="link ? t('admin.links.editTitle') : t('admin.links.newTitle')">
        <form class="link-editor" data-test="link-editor" @submit.prevent="submit">
            <LocalizedField v-model="form.title" :label="t('admin.links.fields.title')" name="title" :max="LIMITS.linkTitle" required :errors="{ en: errors.title, fr: errors.titleFr }" />
            <LocalizedField v-model="form.description" :label="t('admin.links.fields.description')" name="description" :max="LIMITS.linkDescription" required :errors="{ en: errors.description, fr: errors.descriptionFr }" />
            <FormField :label="t('admin.links.fields.url')" :error="errors.url">
                <input v-model="form.url" type="url" name="url" inputmode="url" :maxlength="LIMITS.linkUrl" required />
            </FormField>
            <FormField :label="t('admin.links.fields.tape')" as="div">
                <RadioGroupRoot :model-value="form.tape" @update:model-value="(value) => { form.tape = String(value); }" class="link-editor__tapes" orientation="horizontal">
                    <RadioGroupItem v-for="tape in TAPES" :key="tape" :value="tape" :class="['link-editor__tape', `link-editor__tape--${tape}`]">
                        <span class="link-editor__swatch" aria-hidden="true" />
                        {{ t(`admin.links.tapes.${tape}`) }}
                    </RadioGroupItem>
                </RadioGroupRoot>
            </FormField>
            <FormActions>
                <BaseButton variant="ghost" @click="open = false">{{ t('common.cancel') }}</BaseButton>
                <BaseButton type="submit" :loading="saving">{{ t('common.save') }}</BaseButton>
            </FormActions>
        </form>
    </BaseModal>
</template>

<style scoped>
.link-editor { display: flex; flex-direction: column; gap: var(--space-4); }
.link-editor__tapes { display: flex; flex-wrap: wrap; gap: var(--space-2); }

.link-editor__tape {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 0.0625rem solid var(--color-border-strong);
    border-radius: var(--radius);
    background: var(--color-surface);
    font-size: var(--font-size-md);
    cursor: pointer;
}

.link-editor__tape[data-state="checked"] { border-color: var(--color-accent); box-shadow: var(--focus-ring); }

.link-editor__swatch { width: 2rem; height: 0.75rem; border-radius: 0.125rem; }
.link-editor__tape--leaf .link-editor__swatch { background: repeating-linear-gradient(-45deg, var(--tape-leaf) 0 0.25rem, var(--tape-leaf-light) 0.25rem 0.5rem); }
.link-editor__tape--blossom .link-editor__swatch { background: radial-gradient(circle, var(--tape-blossom-dot) 0 0.1rem, transparent 0.12rem) 0 0 / 0.4rem 0.4rem, var(--tape-blossom); }
</style>
