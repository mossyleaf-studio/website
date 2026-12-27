<script setup>
import { computed, ref } from 'vue';
import { Check, ChevronDown } from '@lucide/vue';
import { SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectPortal, SelectRoot, SelectTrigger, SelectValue, SelectViewport } from 'reka-ui';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

defineOptions({ inheritAttrs: false });

const props = defineProps({
    options: { type: Array, required: true },
    placeholder: { type: String, default: undefined },
});
const model = defineModel({ type: [String, Number, null], default: '' });

const open = ref(false);

const NONE = '__none__';
const toItemValue = (value) => (value === '' || value === null ? NONE : String(value));

const items = computed(() => props.options.map((option) => ({ ...option, itemValue: toItemValue(option.value) })));

const selected = computed({
    get: () => items.value.find((option) => option.value === model.value)?.itemValue ?? '',
    set: (itemValue) => {
        model.value = items.value.find((option) => option.itemValue === itemValue)?.value ?? null;
    },
});

function focusPressed(event) {
    event.currentTarget.focus();
}

function keepMovedFocus(event) {
    if (document.activeElement && document.activeElement !== document.body) event.preventDefault();
}
</script>

<template>
    <SelectRoot v-model="selected" v-model:open="open">
        <SelectTrigger class="control select" v-bind="$attrs" @pointerdown="focusPressed">
            <SelectValue class="select__value" :placeholder="placeholder ?? t('common.choose')" />
            <ChevronDown class="select__chevron" size="1rem" aria-hidden="true" />
        </SelectTrigger>
        <SelectPortal>
            <SelectContent class="popover select__content" position="popper" :side-offset="4" :disable-outside-pointer-events="open" @close-auto-focus="keepMovedFocus">
                <SelectViewport class="select__viewport">
                    <SelectItem v-for="item in items" :key="item.itemValue" :value="item.itemValue" class="popover__item">
                        <SelectItemText>{{ item.label }}</SelectItemText>
                        <SelectItemIndicator class="popover__indicator"><Check size="0.875rem" aria-hidden="true" /></SelectItemIndicator>
                    </SelectItem>
                </SelectViewport>
            </SelectContent>
        </SelectPortal>
    </SelectRoot>
</template>

<style scoped>
.select { display: inline-flex; align-items: center; justify-content: space-between; gap: var(--space-2); text-align: left; cursor: pointer; }
.select__value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.select[data-placeholder] .select__value { color: var(--color-subtle); }
.select__chevron { flex-shrink: 0; color: var(--color-muted); }
</style>

<style>
.select__content { min-width: var(--reka-select-trigger-width); max-width: min(24rem, 90vw); max-height: var(--reka-select-content-available-height); overflow: hidden; }
.select__viewport { padding: var(--space-1); }
</style>
