<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '../../ui/PageHeader.vue';
import FontSection from '../components/content/FontSection.vue';
import LogoSection from '../components/content/LogoSection.vue';
import TextSection from '../components/content/TextSection.vue';
import { LIMITS } from '../../../domain/limits.js';
import { usePreview } from '../../../application/usePublication.js';
import { useTexts } from '../../../application/useTexts.js';

const { t } = useI18n();
const { texts, load } = useTexts();
const { shop, about, note } = usePreview();
const previewOf = (href, label) => (href.value ? { href: href.value, label: t(label) } : null);
load();

const sections = computed(() => [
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
        <template v-if="texts">
            <LogoSection :logo="texts.logo" />
            <FontSection :values="texts" />
            <TextSection v-for="section in sections" :key="section.section" v-bind="section" :values="texts" />
        </template>
    </div>
</template>

<style scoped>
.texts-page { display: flex; flex-direction: column; gap: var(--space-5); }
</style>
