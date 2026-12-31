<script setup lang="ts">
import { CircleAlert, History } from '@lucide/vue';
import { computed, nextTick, useTemplateRef } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import FormDisclosure from '../../ui/FormDisclosure.vue';
import PageHeader from '../../ui/PageHeader.vue';
import ReleaseItems from '../components/layout/ReleaseItems.vue';
import { useChangelog } from '../../../application/useChangelog.ts';
import { isUserSection } from '../../../domain/changelog.ts';
import { dateFormat } from '../../../i18n/locale.ts';

const { t } = useI18n();
const { changelog, failed, reload } = useChangelog();
const date = dateFormat({ dateStyle: 'medium' });
const unavailable = computed(() => failed.value || changelog.value?.available === false);
const root = useTemplateRef<HTMLElement>('root');

async function retry() {
    const main = root.value?.closest('main');
    main?.focus({ preventScroll: true });
    await reload();
    await nextTick();
    if (document.activeElement === main) root.value?.querySelector('button')?.focus();
}
</script>

<template>
    <div ref="root" class="changelog-page">
        <PageHeader :title="t('admin.changelog.title')" :subtitle="t('admin.changelog.intro')" />

        <EmptyState v-if="unavailable" :icon="CircleAlert" :title="t('admin.changelog.unavailable')" data-test="changelog-unavailable">
            <BaseButton variant="secondary" @click="retry">{{ t('admin.retry') }}</BaseButton>
        </EmptyState>

        <p v-else-if="!changelog" class="changelog-page__note" role="status">{{ t('admin.changelog.loading') }}</p>

        <EmptyState v-else-if="!changelog.releases.length" :icon="History" :title="t('admin.changelog.empty')" />

        <template v-else>
            <BaseCard v-for="(release, index) in changelog.releases" :key="release.tag" data-test="release">
                <FormDisclosure :title="release.tag" :summary="date.format(new Date(release.publishedAt))" :open="index === 0">
                    <p v-if="!release.sections.length" class="changelog-page__note">{{ t('admin.changelog.noNotes') }}</p>
                    <template v-for="section in release.sections" :key="section.title">
                        <FormDisclosure v-if="section.title" lang="en" :title="section.title" :summary="String(section.items.length)" :open="isUserSection(section)">
                            <ReleaseItems :items="section.items" />
                        </FormDisclosure>
                        <ReleaseItems v-else :items="section.items" />
                    </template>
                </FormDisclosure>
            </BaseCard>
        </template>
    </div>
</template>

<style scoped>
.changelog-page { display: flex; flex-direction: column; gap: var(--space-4); }
.changelog-page__note { margin: 0; color: var(--color-muted); }
</style>
