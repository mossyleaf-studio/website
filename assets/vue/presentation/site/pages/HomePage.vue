<script setup lang="ts">
import type { HomeData } from '../../../domain/pageTypes.ts';
import CollectionTiles from '../components/products/CollectionTiles.vue';
import ConventionTeaser from '../components/conventions/ConventionTeaser.vue';
import Markdown from '../components/shared/Markdown.vue';
import PaperSheet from '../components/shared/PaperSheet.vue';
import PillButton from '../components/shared/PillButton.vue';
import ProductCarousel from '../components/products/ProductCarousel.vue';

defineProps<{ data: HomeData }>();
</script>

<template>
    <div class="home">
        <div class="home__hero">
            <h1 class="home__title">{{ data.intro }}</h1>
            <p v-if="data.shopUrl">
                <PillButton :href="data.shopUrl" data-shop>{{ $t('home.shopLink') }}</PillButton>
            </p>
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

        <PaperSheet tag="section" tape="leaf" class="home__about" aria-labelledby="about-title">
            <div class="home__about-body">
                <h2 id="about-title" class="home__heading">{{ data.about.title }}</h2>
                <Markdown v-if="data.about.text.length" class="home__about-text" :nodes="data.about.text" />
            </div>
            <p>
                <PillButton :href="data.about.url" tone="paper">{{ $t('home.aboutLink') }}</PillButton>
            </p>
        </PaperSheet>

        <section v-if="data.collections" class="home__shelf" aria-labelledby="collections-title">
            <h2 id="collections-title" class="home__heading">{{ $t('home.collections') }}</h2>
            <CollectionTiles :collections="data.collections" />
        </section>

        <section v-if="data.categories" class="home__shelf" aria-labelledby="categories-title">
            <h2 id="categories-title" class="home__heading">{{ $t('home.categories') }}</h2>
            <ul class="home__pills" data-category-pills>
                <li v-for="category in data.categories" :key="category.key">
                    <PillButton :href="category.url" tone="paper" data-test="category-pill">{{ category.label }}</PillButton>
                </li>
            </ul>
        </section>

        <ConventionTeaser :convention="data.nextConvention" />
    </div>
</template>

<style scoped>
.home {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-7);
}

.home__hero {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    align-items: end;
    gap: var(--space-4);
}

.home__title {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-title);
    line-height: 1.15;
    overflow-wrap: anywhere;
    text-wrap: balance;
}

.home__shelf {
    display: grid;
    gap: var(--space-5);
}

.home__heading {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: var(--font-size-section);
    line-height: 1.15;
    overflow-wrap: anywhere;
}

.home__about-body {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
}

.home__about-text {
    max-width: var(--measure);
}

.home__about > p {
    display: grid;
}

.home__pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem;
    margin: 0;
    padding: 0;
    list-style: none;
}

.home__pills > li {
    display: flex;
    min-width: 0;
    max-width: 100%;
}

@media (min-width: 40rem) {
    .home {
        gap: 4rem;
    }

    .home__hero {
        grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
        gap: var(--space-7);
    }

    .home .home__about {
        grid-template-columns: minmax(0, 1fr) auto;
        column-gap: var(--space-6);
        align-items: center;
    }
}
</style>
