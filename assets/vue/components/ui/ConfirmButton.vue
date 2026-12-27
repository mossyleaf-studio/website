<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from './BaseButton.vue';
import ConfirmDialog from './ConfirmDialog.vue';
import IconButton from './IconButton.vue';

const { t } = useI18n();

const props = defineProps({
    label: { type: String, required: true },
    confirmLabel: { type: String, default: undefined },
    cancelLabel: { type: String, default: undefined },
    message: { type: String, default: undefined },
    icon: { type: [Object, Function], default: null },
    variant: { type: String, default: 'ghost' },
    destructive: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
});
const emit = defineEmits(['confirm']);

const open = ref(false);
const asked = ref(null);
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
