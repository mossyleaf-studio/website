<script setup lang="ts">
import type { AboutData } from '../../../domain/pageTypes.ts';
import ArtGallery from '../components/content/ArtGallery.vue';
import FeaturedArt from '../components/content/FeaturedArt.vue';
import Markdown from '../components/shared/Markdown.vue';

defineProps<{ data: AboutData }>();
</script>

<template>
    <article class="about">
        <h1 class="about__title">{{ data.title }}</h1>
        <div :class="['about__body', { 'about__body--with-art': data.featured }]">
            <Markdown class="about__text" data-paragraphs :nodes="data.text" />
            <FeaturedArt v-if="data.featured" class="about__art" :artwork="data.featured" />
        </div>
        <ArtGallery v-if="data.gallery.artworks.length" class="about__gallery" :title="data.gallery.title" :artworks="data.gallery.artworks" />
    </article>
</template>

<style scoped>
.about {
    display: grid;
    gap: var(--space-7);
}

.about__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2.125rem, 1.5rem + 2.5vw, var(--font-size-3xl));
    line-height: 1.08;
}

.about__body {
    display: grid;
    gap: var(--space-7);
    align-items: start;
}


.about__text {
    max-width: var(--measure);
}

.about__art {
    width: min(100%, 32rem);
    justify-self: center;
    rotate: -1deg;
}

.about__art :deep(img),
.about__gallery :deep(img) {
    border-radius: var(--radius-photo);
}

@media (min-width: 56rem) {
    .about__body--with-art {
        grid-template-columns: minmax(0, 38rem) minmax(0, 1fr);
        gap: var(--space-8);
    }
}
</style>
