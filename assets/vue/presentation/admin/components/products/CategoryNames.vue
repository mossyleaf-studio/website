<script setup lang="ts">
import { describeError } from '../../../../application/describeError.ts';
import { ArrowDown, ArrowUp, Tags } from '@lucide/vue';
import { nextTick, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../../ui/BaseButton.vue';
import BaseModal from '../../../ui/BaseModal.vue';
import EmptyState from '../../../ui/EmptyState.vue';
import FormActions from '../../../ui/FormActions.vue';
import IconButton from '../../../ui/IconButton.vue';
import LocalizedField from '../../../ui/LocalizedField.vue';
import { ApiError } from '../../../../domain/apiError.ts';
import { useFormDirty } from '../../../../application/useFormDirty.ts';
import { useToast } from '../../../../application/useToast.ts';
import { LIMITS } from '../../../../domain/limits.ts';
import { bulkProgress } from '../../../composables/useSelection.ts';
import { useCategories } from '../../../../application/useCategories.ts';
import type { Category } from '../../../../domain/catalogueTypes.ts';

const open = defineModel<boolean>('open', { required: true });

const { t } = useI18n();
const toast = useToast();
const { categories, label, reorder } = useCategories();

const labels = reactive<Partial<Record<string, Record<'en' | 'fr', string>>>>({});
const errors = ref<Partial<Record<string, Partial<Record<'label' | 'labelFr', string>>>>>({});
const saving = ref(false);
const moving = ref(false);
const form = ref<HTMLFormElement | null>(null);

watch(open, (isOpen) => {
    if (!isOpen) return;
    errors.value = {};
    categories.value.forEach((category) => { labels[category.id] = { en: category.label, fr: category.labelFr }; });
});

watch(categories, (list) => {
    list.forEach((category) => { labels[category.id] ??= { en: category.label, fr: category.labelFr }; });
}, { immediate: true });

const labelOf = (category: Category) => labels[category.id] ?? { en: category.label, fr: category.labelFr };
const changed = (category: Category) => labelOf(category).en !== category.label || labelOf(category).fr !== category.labelFr;
const { dirty } = useFormDirty(() => open.value && categories.value.some(changed));

async function move(index: number, offset: number) {
    const list = [...categories.value];
    const [category] = list.splice(index, 1);
    if (!category) return;
    list.splice(index + offset, 0, category);
    moving.value = true;
    await toast.attempt(() => reorder(list.map((item) => item.id)));
    moving.value = false;
    await nextTick();
    const [up, down] = form.value?.querySelectorAll<HTMLElement>(`[data-category="${category.id}"] .category-names__moves button`) ?? [];
    const [pressed, other] = offset < 0 ? [up, down] : [down, up];
    (pressed?.ariaDisabled === 'true' ? other : pressed)?.focus();
}

async function submit() {
    saving.value = true;
    errors.value = {};
    let failed = false;
    for (const category of categories.value.filter(changed)) {
        try {
            const stored = await label(category.id, { label: labelOf(category).en, labelFr: labelOf(category).fr });
            labels[category.id] = { en: stored.label, fr: stored.labelFr };
        } catch (error) {
            failed = true;
            errors.value = { ...errors.value, [category.id]: error instanceof ApiError && error.violations.length ? error.fieldErrors : { label: describeError(error) } };
        }
    }
    saving.value = false;
    if (failed) return;
    open.value = false;
    toast.success(t('admin.saved'));
}
</script>

<template>
    <BaseModal v-model:open="open" variant="large" :dirty="dirty" :title="t('admin.categories.title')">
        <form ref="form" class="category-names" data-test="category-names" @submit.prevent="submit">
            <EmptyState v-if="!categories.length" :icon="Tags" :title="t('admin.categories.empty')" :hint="t('admin.categories.emptyDetail')" />
            <template v-else>
                <p class="category-names__hint">{{ t('admin.categories.hint') }}</p>
                <div v-for="(category, index) in categories" :key="category.id" class="category-names__row" :data-category="category.id">
                    <LocalizedField
                        :model-value="labelOf(category)"
                        :label="category.name"
                        :hint="t('admin.categories.emptyHint', { name: category.name })"
                        :name="`label-${category.id}`"
                        :max="LIMITS.categoryLabel"
                        own-default
                        :errors="{ en: errors[category.id]?.label, fr: errors[category.id]?.labelFr }"
                        data-test="category-label"
                        @update:model-value="(value) => { labels[category.id] = value; }"
                    />
                    <div class="category-names__moves">
                        <IconButton :icon="ArrowUp" :label="t('admin.categories.moveUp', { name: category.name })" :disabled="moving || bulkProgress !== null || index === 0" data-test="category-move-up" @click="move(index, -1)" />
                        <IconButton :icon="ArrowDown" :label="t('admin.categories.moveDown', { name: category.name })" :disabled="moving || bulkProgress !== null || index === categories.length - 1" data-test="category-move-down" @click="move(index, 1)" />
                    </div>
                </div>
                <FormActions>
                    <BaseButton variant="ghost" @click="open = false">{{ t('common.cancel') }}</BaseButton>
                    <BaseButton type="submit" :loading="saving" data-test="category-names-save">{{ t('admin.categories.save') }}</BaseButton>
                </FormActions>
            </template>
        </form>
    </BaseModal>
</template>

<style scoped>
.category-names { display: flex; flex-direction: column; gap: var(--space-4); }
.category-names__row { display: flex; align-items: center; gap: var(--space-2); }
.category-names__row > :first-child { flex: 1; min-width: 0; }
.category-names__moves { display: flex; flex-direction: column; gap: var(--space-1); }
.category-names__hint { color: var(--color-muted); font-size: var(--font-size-md); }
</style>
