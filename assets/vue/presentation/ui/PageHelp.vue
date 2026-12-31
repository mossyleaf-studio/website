<script setup lang="ts">
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui';
import { useI18n } from 'vue-i18n';

const { summary } = defineProps<{ summary: string }>();
defineSlots<{ default?: () => unknown }>();
const { t } = useI18n();
</script>

<template>
    <CollapsibleRoot class="page-help">
        <p class="page-help__summary">
            {{ summary }}
            <CollapsibleTrigger class="page-help__toggle">{{ t('common.pageHelp') }}</CollapsibleTrigger>
        </p>
        <CollapsibleContent><slot /></CollapsibleContent>
    </CollapsibleRoot>
</template>

<style scoped>
.page-help__summary { margin: 0; }
.page-help__toggle { padding: 0; border: none; background: none; color: var(--color-accent-strong); cursor: pointer; text-decoration: underline; text-underline-offset: 0.1875rem; }
</style>
