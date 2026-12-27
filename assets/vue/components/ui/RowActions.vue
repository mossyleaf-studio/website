<script setup>
import { MoreHorizontal } from '@lucide/vue';
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger } from 'reka-ui';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import IconButton from './IconButton.vue';

defineProps({
    name: { type: String, required: true },
    items: { type: Array, required: true },
});
const { t } = useI18n();
const open = ref(false);
</script>

<template>
    <DropdownMenuRoot v-model:open="open">
        <DropdownMenuTrigger as-child>
            <IconButton class="row-actions__trigger" :icon="MoreHorizontal" :label="t('ui.rowActions.label', { name })" aria-haspopup="menu" @keydown.up.prevent="open = true" />
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
            <DropdownMenuContent class="popover row-actions__content" align="end" :side-offset="4">
                <DropdownMenuItem v-for="item in items" :key="item.label" class="popover__item row-actions__item" :disabled="item.disabled === true" :data-test="item.test" @select="item.run()">
                    <component :is="item.icon" size="1rem" :stroke-width="1.75" aria-hidden="true" />
                    {{ item.label }}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenuPortal>
    </DropdownMenuRoot>
</template>

<style>
.row-actions__content { min-width: 12rem; padding: var(--space-1); }
.row-actions__content .row-actions__item { justify-content: flex-start; }
</style>
