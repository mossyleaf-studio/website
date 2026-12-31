<script setup lang="ts">
import { X } from '@lucide/vue';
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { holdFocus } from '../composables/holdFocus.ts';
import ConfirmDialog from './ConfirmDialog.vue';

const { t } = useI18n();

const props = withDefaults(defineProps<{ title: string; variant?: 'dialog' | 'drawer'; dirty?: boolean | undefined }>(), { variant: 'dialog', dirty: false });
const open = defineModel<boolean>('open', { required: true });
defineSlots<{ default?: () => unknown }>();
let giveBack: ReturnType<typeof holdFocus> | null = null;
const discarding = ref(false);

defineExpose({ handFocusTo: (focus: ReturnType<typeof holdFocus>) => { giveBack = focus; } });

watch(open, (opened) => {
    const active = document.activeElement;
    if (!opened) discarding.value = false;
    else giveBack = active instanceof HTMLElement && active !== document.body ? holdFocus(active) : null;
}, { immediate: true, flush: 'sync' });

function requestOpen(value: boolean) {
    if (!value && props.dirty) discarding.value = true;
    else open.value = value;
}

function keepOnMessage(event: Event) {
    if (event.target instanceof Element && event.target.closest('.toast')) event.preventDefault();
}

function restoreTrigger(event: Event) {
    const leaving = document.activeElement?.closest('[role="alertdialog"]') ?? (event.target instanceof Node ? event.target : null);
    void nextTick(() => giveBack?.(leaving));
}

function focusFirstField(event: Event) {
    const panel = event.target;
    if (!(panel instanceof Element)) return;
    const field = panel.querySelector<HTMLElement>('.modal__body [data-autofocus]') ?? panel.querySelector<HTMLElement>('.modal__body :is(input, textarea, button, [role="combobox"])');
    if (field) {
        event.preventDefault();
        field.focus();
    }
}
</script>

<template>
    <DialogRoot :open="open" @update:open="requestOpen">
        <DialogPortal>
            <DialogOverlay :class="['modal', `modal--${variant}`]">
                <DialogContent class="modal__panel" :aria-describedby="undefined" @interact-outside="keepOnMessage" @open-auto-focus="focusFirstField" @close-auto-focus="restoreTrigger">
                    <header class="modal__header">
                        <DialogTitle class="modal__title">{{ title }}</DialogTitle>
                        <DialogClose class="modal__close" :aria-label="t('common.close')"><X size="1.125rem" aria-hidden="true" /></DialogClose>
                    </header>
                    <div class="modal__body"><slot /></div>
                </DialogContent>
            </DialogOverlay>
        </DialogPortal>
        <ConfirmDialog
            v-model:open="discarding"
            :title="t('ui.discard.title')"
            :message="t('ui.discard.message')"
            :confirm-label="t('ui.discard.action')"
            :cancel-label="t('ui.discard.keep')"
            @confirm="open = false"
        />
    </DialogRoot>
</template>
