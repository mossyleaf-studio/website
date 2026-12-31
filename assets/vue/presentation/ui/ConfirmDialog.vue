<script setup lang="ts">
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
import { holdFocus } from '../composables/holdFocus.ts';
import BaseButton from './BaseButton.vue';

const { t } = useI18n();

withDefaults(defineProps<{
    title: string;
    message: string;
    confirmLabel: string;
    cancelLabel?: string | undefined;
    destructive?: boolean | undefined;
    confirmTest?: string | undefined;
}>(), { cancelLabel: undefined, destructive: false, confirmTest: undefined });
const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ confirm: []; closed: [] }>();

let giveBack: ReturnType<typeof holdFocus> | null = null;

watch(open, (opened) => {
    const active = document.activeElement;
    if (opened) giveBack = active instanceof HTMLElement && active !== document.body ? holdFocus(active) : null;
}, { immediate: true, flush: 'sync' });

function restoreOpener(event: Event) {
    if (giveBack) event.preventDefault();
    const leaving = event.target instanceof Node ? event.target : null;
    void nextTick(() => {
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
