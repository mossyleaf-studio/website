<script setup>
import {
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogOverlay,
    AlertDialogPortal,
    AlertDialogRoot,
    AlertDialogTitle,
} from 'reka-ui';
import { nextTick, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { holdFocus } from '../../composables/holdFocus.js';
import BaseButton from './BaseButton.vue';

const { t } = useI18n();

defineProps({
    title: { type: String, required: true },
    message: { type: String, required: true },
    confirmLabel: { type: String, required: true },
    cancelLabel: { type: String, default: undefined },
    destructive: { type: Boolean, default: false },
    confirmTest: { type: String, default: undefined },
});
const open = defineModel('open', { type: Boolean, required: true });
const emit = defineEmits(['confirm', 'closed']);

let giveBack = null;

watch(open, (opened) => {
    if (opened) giveBack = document.activeElement === document.body ? null : holdFocus(document.activeElement);
}, { immediate: true, flush: 'sync' });

function restoreOpener(event) {
    if (giveBack) event.preventDefault();
    const leaving = event.target;
    nextTick(() => {
        giveBack?.(leaving);
        emit('closed');
    });
}
</script>

<template>
    <AlertDialogRoot v-model:open="open">
        <AlertDialogPortal>
            <AlertDialogOverlay class="modal modal--alert">
                <AlertDialogContent class="modal__panel" @close-auto-focus="restoreOpener">
                    <AlertDialogTitle class="modal__title">{{ title }}</AlertDialogTitle>
                    <AlertDialogDescription class="confirm-dialog__message">{{ message }}</AlertDialogDescription>
                    <div class="actions-row">
                        <AlertDialogCancel as-child><BaseButton variant="ghost">{{ cancelLabel ?? t('common.cancel') }}</BaseButton></AlertDialogCancel>
                        <AlertDialogAction as-child><BaseButton :variant="destructive ? 'danger' : 'primary'" :data-test="confirmTest" @click="emit('confirm')">{{ confirmLabel }}</BaseButton></AlertDialogAction>
                    </div>
                </AlertDialogContent>
            </AlertDialogOverlay>
        </AlertDialogPortal>
    </AlertDialogRoot>
</template>

<style>
.confirm-dialog__message { min-height: 0; margin: 0; overflow-y: auto; overflow-wrap: anywhere; color: var(--color-muted); }
</style>
