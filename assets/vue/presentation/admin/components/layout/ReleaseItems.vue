<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Release } from '../../../../domain/contentTypes.ts';
import { pullRequestUrl } from '../../../../domain/changelog.ts';

defineProps<{ items: Release['sections'][number]['items'] }>();

const { t } = useI18n();
</script>

<template>
    <ul class="release-items" lang="en">
        <li v-for="(item, position) in items" :key="position">
            <strong v-if="item.scope">{{ item.scope }}: </strong>{{ item.subject }}
            <a
                v-if="item.pullRequest"
                class="release-items__pull-request"
                :href="pullRequestUrl(item.pullRequest)"
                :lang="$i18n.locale"
                :aria-label="t('admin.changelog.pullRequest', { number: item.pullRequest })"
                target="_blank"
                rel="noopener noreferrer"
            >#{{ item.pullRequest }}</a>
        </li>
    </ul>
</template>

<style scoped>
.release-items { display: flex; flex-direction: column; gap: var(--space-2); margin: 0; padding-left: var(--space-5); font-size: var(--font-size-md); overflow-wrap: anywhere; }
.release-items__pull-request { color: var(--color-muted); font-size: var(--font-size-sm); }
</style>
