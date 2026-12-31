<script setup lang="ts">
import type { HomeData } from '../../../domain/pageTypes.ts';
import CategoryTiles from '../components/products/CategoryTiles.vue';
import ConventionTeaser from '../components/conventions/ConventionTeaser.vue';
import FeaturedArt from '../components/content/FeaturedArt.vue';
import Markdown from '../components/shared/Markdown.vue';
import PaperSheet from '../components/shared/PaperSheet.vue';
import PillButton from '../components/shared/PillButton.vue';
import ProductCarousel from '../components/products/ProductCarousel.vue';

defineProps<{ data: HomeData }>();
</script>

<template>
    <div class="home">
        <div :class="['home__hero', { 'home__hero--solo': !data.featured }]">
            <div class="home__lead">
                <h1 class="home__title">{{ data.intro }}</h1>
                <p v-if="data.shopUrl">
                    <PillButton :href="data.shopUrl" data-shop>{{ $t('home.shopLink') }}</PillButton>
                </p>
            </div>
            <FeaturedArt v-if="data.featured" class="home__art" :artwork="data.featured" />
        </div>

        <section v-if="data.picks" aria-labelledby="picks-title" data-picks>
            <ProductCarousel :products="data.picks" labelledby="picks-title" eager>
                <h2 id="picks-title" class="home__heading">{{ $t('home.picks') }}</h2>
            </ProductCarousel>
        </section>

        <section v-if="data.latest" aria-labelledby="latest-title" data-latest>
            <ProductCarousel :products="data.latest" labelledby="latest-title" :eager="!data.picks">
                <h2 id="latest-title" class="home__heading">{{ $t('home.latest') }}</h2>
            </ProductCarousel>
        </section>

        <PaperSheet tag="section" tape="blossom" class="home__about" aria-labelledby="about-title">
            <h2 id="about-title" class="home__about-title">{{ data.about.title }}</h2>
            <Markdown v-if="data.about.text.length" class="home__about-text" :nodes="data.about.text" />
            <p class="home__about-more">
                <PillButton :href="data.about.url" tone="paper">{{ $t('home.aboutLink') }}</PillButton>
            </p>
        </PaperSheet>

        <section v-if="data.categories" class="home__shelf" aria-labelledby="categories-title">
            <h2 id="categories-title" class="home__heading">{{ $t('home.categories') }}</h2>
            <CategoryTiles :categories="data.categories" />
        </section>

        <ConventionTeaser :convention="data.nextConvention" />
    </div>
</template>

<style scoped>
.home {
    display: grid;
    gap: var(--space-9);
}

.home__hero {
    display: grid;
    gap: var(--space-7);
    align-items: center;
}

.home__title {
    max-width: 20ch;
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: clamp(2rem, 1.25rem + 2.75vw, 3.375rem);
    line-height: 1.08;
    letter-spacing: -0.01em;
    text-wrap: balance;
}

.home__lead {
    display: grid;
    gap: var(--space-6);
    justify-items: start;
}

.home__hero--solo .home__lead {
    justify-items: center;
}

.home__hero--solo .home__title {
    max-width: 22ch;
    text-align: center;
}

.home__shelf {
    display: grid;
    gap: var(--space-6);
}

.home__heading {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-2xl);
    line-height: 1.15;
}

.home__art {
    width: min(100%, 40rem);
    justify-self: center;
    rotate: 1.5deg;
}

.home__about {
    width: min(100%, 44rem);
    justify-self: center;
}

.home__about-title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-2xl);
    line-height: 1.15;
}

.home__about-text {
    max-width: var(--measure);
}

.home__art :deep(img) {
    border-radius: var(--radius-photo);
}

@media (min-width: 56rem) {
    .home__hero {
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: var(--space-8);
    }

    .home__hero--solo {
        grid-template-columns: none;
        padding-block: var(--space-8);
    }
}
</style>
