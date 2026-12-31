<script setup lang="ts">
import { describeError } from '../../../../application/describeError.ts';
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
import { conventionForm, conventionPayload } from '../../../../domain/conventions.ts';
import { LIMITS } from '../../../../domain/limits.ts';
import { useConventions } from '../../../../application/useConventions.ts';
import type { Convention } from '../../../../domain/contentTypes.ts';

const props = withDefaults(defineProps<{ convention?: Convention | null }>(), { convention: null });

const open = defineModel<boolean>('open', { required: true });

const { t } = useI18n();
const toast = useToast();
const conventions = useConventions();

const form = reactive(conventionForm());
const errors = ref<Partial<Record<'name' | 'place' | 'startsOn' | 'endsOn' | 'url' | 'note' | 'noteFr', string>>>({});
const saving = ref(false);
const { dirty, settle } = useFormDirty(() => form);

watch(open, (isOpen) => {
    if (!isOpen) {
        settle();
        return;
    }
    errors.value = {};
    Object.assign(form, conventionForm(props.convention));
    settle();
});

async function submit() {
    saving.value = true;
    errors.value = {};
    try {
        if (props.convention) {
            await conventions.edit(props.convention.id, conventionPayload(form));
        } else {
            await conventions.create(conventionPayload(form));
        }
        await conventions.load();
        open.value = false;
        toast.success(t('admin.saved'));
    } catch (error) {
        if (error instanceof ApiError && error.violations.length) {
            errors.value = error.fieldErrors;
        } else if (error instanceof ApiError && error.status === 422) {
            errors.value = { endsOn: describeError(error) };
        } else {
            toast.error(describeError(error));
        }
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <BaseModal v-model:open="open" variant="large" :dirty="dirty" :title="convention ? t('admin.conventions.editTitle') : t('admin.conventions.newTitle')">
        <form class="convention-editor" data-test="convention-editor" @submit.prevent="submit">
            <p v-if="convention?.sourced" class="convention-editor__sourced" data-test="convention-sourced-hint">{{ t('admin.conventions.sourcedHint') }}</p>
            <FormField :label="t('admin.conventions.fields.name')" :error="errors.name">
                <input v-model="form.name" type="text" :readonly="convention?.sourced" name="name" :maxlength="LIMITS.conventionName" required />
            </FormField>
            <FormField :label="t('admin.conventions.fields.place')" :error="errors.place">
                <input v-model="form.place" type="text" :readonly="convention?.sourced" name="place" :maxlength="LIMITS.conventionPlace" required />
            </FormField>
            <div class="convention-editor__dates">
                <FormField :label="t('admin.conventions.fields.startsOn')" :error="errors.startsOn">
                    <input v-model="form.startsOn" type="date" :readonly="convention?.sourced" name="startsOn" required />
                </FormField>
                <FormField :label="t('admin.conventions.fields.endsOn')" :error="errors.endsOn">
                    <input v-model="form.endsOn" type="date" :readonly="convention?.sourced" name="endsOn" :min="form.startsOn || undefined" required />
                </FormField>
            </div>
            <FormField v-slot="{ describedBy }" :label="t('admin.conventions.fields.url')" :hint="t('admin.conventions.urlHint')" :error="errors.url">
                <input v-model="form.url" :aria-describedby="describedBy" type="url" name="url" inputmode="url" :maxlength="LIMITS.conventionUrl" placeholder="https://" />
            </FormField>
            <LocalizedField v-model="form.note" :label="t('admin.conventions.fields.note')" name="note" :max="LIMITS.conventionNote" :rows="3" markdown :errors="{ en: errors.note, fr: errors.noteFr }" />
            <FormActions>
                <BaseButton variant="ghost" @click="open = false">{{ t('common.cancel') }}</BaseButton>
                <BaseButton type="submit" :loading="saving">{{ t('common.save') }}</BaseButton>
            </FormActions>
        </form>
    </BaseModal>
</template>

<style scoped>
.convention-editor { display: flex; flex-direction: column; gap: var(--space-4); }
.convention-editor__sourced { color: var(--color-muted); font-size: var(--font-size-md); }
.convention-editor input[readonly] { background: var(--color-bg); color: var(--color-muted); }
.convention-editor__dates { display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); }
</style>
