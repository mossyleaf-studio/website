<script setup lang="ts">
import { CircleAlert } from '@lucide/vue';
import { computed, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import BaseButton from '../../ui/BaseButton.vue';
import BaseCard from '../../ui/BaseCard.vue';
import EmptyState from '../../ui/EmptyState.vue';
import PageHeader from '../../ui/PageHeader.vue';
import FontSection from '../components/content/FontSection.vue';
import LogoSection from '../components/content/LogoSection.vue';
import TextSection from '../components/content/TextSection.vue';
import { LIMITS } from '../../../domain/limits.ts';
import { useLoad } from '../../../application/useLoad.ts';
import { usePreview } from '../../../application/usePublication.ts';
import { useTexts } from '../../../application/useTexts.ts';
import type { TextSectionData } from '../textSection.ts';

const { t } = useI18n();
const { texts, load } = useTexts();
const { shop, about, note } = usePreview();
const previewOf = (href: Ref<string | null | undefined>, label: string) => (href.value ? { href: href.value, label: t(label) } : null);
const { failed, loading, fetch } = useLoad(load);

const sections = computed((): TextSectionData[] => [
    {
        section: 'identity',
        title: t('admin.texts.identity.title'),
        preview: previewOf(shop, 'admin.texts.seeShop'),
        fields: [
            { name: 'studioName', source: 'studioName', label: t('admin.texts.identity.studioName'), max: LIMITS.studioName },
            { name: 'intro', source: 'intro', label: t('admin.texts.identity.intro'), max: LIMITS.intro, rows: 2, localized: true },
            { name: 'searchTitle', source: 'searchTitle', label: t('admin.texts.identity.searchTitle'), max: LIMITS.searchTitle, hint: t('admin.texts.identity.searchTitleHint'), localized: true, optional: true, ownDefault: true },
            { name: 'metaDescription', source: 'metaDescription', label: t('admin.texts.identity.metaDescription'), max: LIMITS.metaDescription, rows: 3, localized: true },
        ],
    },
    {
        section: 'home-note',
        title: t('admin.texts.homeNote.title'),
        preview: previewOf(note, 'admin.texts.seeHome'),
        fields: [
            { name: 'title', source: 'homeNoteTitle', label: t('admin.texts.homeNote.noteTitle'), max: LIMITS.title },
            { name: 'text', source: 'homeNoteText', label: t('admin.texts.homeNote.text'), max: LIMITS.homeNote, rows: 5, markdown: true },
        ],
    },
    {
        section: 'about',
        title: t('admin.texts.about.title'),
        preview: previewOf(about, 'admin.texts.seeShop'),
        fields: [
            { name: 'title', source: 'aboutTitle', label: t('admin.texts.about.aboutTitle'), max: LIMITS.title, localized: true },
            { name: 'text', source: 'aboutText', label: t('admin.texts.about.text'), max: LIMITS.about, rows: 8, markdown: true, localized: true },
        ],
    },
    {
        section: 'gallery',
        title: t('admin.texts.gallery.title'),
        preview: previewOf(about, 'admin.texts.seeShop'),
        fields: [
            { name: 'title', source: 'galleryTitle', label: t('admin.texts.gallery.galleryTitle'), max: LIMITS.title, localized: true },
        ],
    },
    {
        section: 'shop-notes',
        title: t('admin.texts.shopNotes.title'),
        fields: [
            { name: 'announcement', source: 'announcement', label: t('admin.texts.shopNotes.announcement'), max: LIMITS.announcement, hint: t('admin.texts.shopNotes.announcementHint'), localized: true, optional: true },
            { name: 'priceNote', source: 'priceNote', label: t('admin.texts.shopNotes.priceNote'), max: LIMITS.priceNote, hint: t('admin.texts.shopNotes.priceNoteHint'), localized: true, optional: true },
        ],
    },
]);
</script>

<template>
    <div class="texts-page">
        <PageHeader :title="t('admin.texts.title')" :subtitle="t('admin.texts.subtitle')" />
        <BaseCard v-if="failed && !texts">
            <EmptyState :icon="CircleAlert" :title="t('admin.texts.loadFailed')" :hint="t('common.error')">
                <BaseButton variant="secondary" :loading="loading" data-focus-after="main" @click="fetch">{{ t('admin.retry') }}</BaseButton>
            </EmptyState>
        </BaseCard>
        <template v-else-if="texts">
            <LogoSection :logo="texts.logo" />
            <FontSection :values="texts" />
            <TextSection v-for="section in sections" :key="section.section" v-bind="section" :values="texts" />
        </template>
    </div>
</template>

<style scoped>
.texts-page { display: flex; flex-direction: column; gap: var(--space-5); }
</style>
