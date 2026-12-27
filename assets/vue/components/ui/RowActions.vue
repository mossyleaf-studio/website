<script setup>
import { MoreHorizontal } from '@lucide/vue';
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui';
import { nextTick, ref, useId } from 'vue';
import { useI18n } from 'vue-i18n';
import ConfirmDialog from './ConfirmDialog.vue';
import IconButton from './IconButton.vue';

defineProps({
    name: { type: String, required: true },
    items: { type: Array, required: true },
});
const { t } = useI18n();
const open = ref(false);
const id = useId();
const asked = ref(null);
const asking = ref(false);
let pending = null;
let confirmed = false;

function choose(item) {
    if (item.destructive) pending = item;
    else item.run();
}

async function ask(event) {
    if (!pending) return;
    event.preventDefault();
    asked.value = pending;
    pending = null;
    document.querySelector(`[data-row-actions="${id}"]`)?.focus();
    await nextTick();
    asking.value = true;
}

function closed() {
    if (!confirmed) return;
    confirmed = false;
    asked.value.run();
}
</script>

<template>
    <DropdownMenuRoot v-model:open="open">
        <DropdownMenuTrigger as-child>
            <IconButton class="row-actions__trigger" :data-row-actions="id" :icon="MoreHorizontal" :label="t('ui.rowActions.label', { name })" aria-haspopup="menu" @keydown.up.prevent="open = true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
            <DropdownMenuContent class="popover row-actions__content" align="end" :side-offset="4" @close-auto-focus="ask">
                <DropdownMenuItem v-for="item in items" :key="item.label" :class="['popover__item', 'row-actions__item', { 'row-actions__item--danger': item.destructive }]" :disabled="item.disabled === true" :data-test="item.test" @select="choose(item)">
                    <component :is="item.icon" size="1rem" :stroke-width="1.75" aria-hidden="true" />
                    {{ item.label }}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenuPortal>
    </DropdownMenuRoot>
    <ConfirmDialog
        v-if="asked"
        v-model:open="asking"
        :title="asked.title ?? asked.label"
        :message="asked.message"
        :confirm-label="t('ui.confirm.action')"
        destructive
        @confirm="confirmed = true"
        @closed="closed"
    />
</template>

<style>
.row-actions__content { min-width: 12rem; padding: var(--space-1); }
.row-actions__content .row-actions__item { justify-content: flex-start; }
.row-actions__content .row-actions__item--danger { color: var(--color-danger); }
</style>
