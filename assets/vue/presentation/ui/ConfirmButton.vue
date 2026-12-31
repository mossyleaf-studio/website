<script setup lang="ts">
import { ref, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from './BaseButton.vue';
import ConfirmDialog from './ConfirmDialog.vue';
import IconButton from './IconButton.vue';

const { t } = useI18n();

const props = withDefaults(defineProps<{
    label: string;
    confirmLabel?: string | undefined;
    cancelLabel?: string | undefined;
    message?: string | undefined;
    icon?: Component | null;
    variant?: 'primary' | 'secondary' | 'danger' | 'delete' | 'ghost';
    destructive?: boolean | undefined;
    disabled?: boolean | undefined;
}>(), { confirmLabel: undefined, cancelLabel: undefined, message: undefined, icon: null, variant: 'ghost', destructive: false, disabled: false });
const emit = defineEmits<{ confirm: [] }>();

const open = ref(false);
const asked = ref<{ title: string; message: string; confirmLabel: string; cancelLabel: string | undefined; destructive: boolean } | null>(null);
let confirmed = false;

function closed() {
    if (!confirmed) return;
    confirmed = false;
    emit('confirm');
}

function ask() {
    asked.value = {
        title: props.label,
        message: props.message ?? t('ui.confirm.message'),
        confirmLabel: props.confirmLabel ?? t('ui.confirm.action'),
        cancelLabel: props.cancelLabel,
        destructive: props.destructive,
    };
    open.value = true;
}
</script>

<template>
    <IconButton v-if="icon" :icon="icon" :label="label" variant="danger" :disabled="disabled" aria-haspopup="dialog" @click="ask" />
    <BaseButton v-else :variant="variant" :disabled="disabled" aria-haspopup="dialog" @click="ask">{{ label }}</BaseButton>
    <ConfirmDialog v-if="asked" v-model:open="open" v-bind="asked" @confirm="confirmed = true" @closed="closed" />
</template>
