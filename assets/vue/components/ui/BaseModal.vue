<script setup>
import { X } from '@lucide/vue';
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import { nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { holdFocus } from '../../composables/holdFocus.js';
import ConfirmDialog from './ConfirmDialog.vue';

const { t } = useI18n();

const props = defineProps({
    title: { type: String, required: true },
    variant: { type: String, default: 'dialog' },
    dirty: { type: Boolean, default: false },
});
const open = defineModel('open', { type: Boolean, required: true });
let giveBack = null;
const discarding = ref(false);

defineExpose({ handFocusTo: (focus) => { giveBack = focus; } });

watch(open, (opened) => {
    if (!opened) discarding.value = false;
    else giveBack = document.activeElement === document.body ? null : holdFocus(document.activeElement);
}, { immediate: true, flush: 'sync' });

function requestOpen(value) {
    if (!value && props.dirty) discarding.value = true;
    else open.value = value;
}

function keepOnMessage(event) {
    if (event.target.closest?.('.toast')) event.preventDefault();
}

function restoreTrigger(event) {
    const leaving = document.activeElement?.closest('[role="alertdialog"]') ?? event.target;
    nextTick(() => giveBack?.(leaving));
}

function focusFirstField(event) {
    const field = event.target.querySelector('.modal__body [data-autofocus]') ?? event.target.querySelector('.modal__body :is(input, textarea, button, [role="combobox"])');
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
