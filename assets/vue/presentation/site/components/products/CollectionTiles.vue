<script setup lang="ts">
import type { CollectionTile } from '../../../../domain/pageTypes.ts';
defineProps<{ collections: CollectionTile[] }>();
</script>

<template>
    <ul class="collection-tiles" data-collection-tiles>
        <li v-for="collection in collections" :key="collection.key" class="collection-tiles__item">
            <a class="collection-tiles__tile" :href="collection.url" data-test="collection-tile">
                <img
                    v-if="collection.image"
                    class="collection-tiles__photo"
                    :src="collection.image.src"
                    :srcset="collection.image.srcset"
                    sizes="(min-width: 87.5rem) 43rem, (min-width: 40rem) 50vw, 100vw"
                    alt=""
                    :width="collection.image.width"
                    :height="collection.image.height"
                    loading="lazy"
                />
                <span v-else class="collection-tiles__photo" />
                <span class="collection-tiles__name">{{ collection.label }}</span>
                <span class="collection-tiles__count">{{ $t('catalogue.count', { count: collection.count }, collection.count) }}</span>
                <span v-if="collection.hidden" class="collection-tiles__count" data-hidden>{{ $t('product.hidden') }}</span>
            </a>
        </li>
    </ul>
</template>

<style scoped>
.collection-tiles {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2.25rem var(--space-5);
    margin: 0;
    padding: 0;
    list-style: none;
}

.collection-tiles__item {
    display: grid;
    min-width: 0;
}

.collection-tiles__tile {
    display: grid;
    align-content: start;
    color: var(--color-ink);
    text-decoration: none;
    border-radius: var(--radius-photo);
}

.collection-tiles__tile:focus-visible {
    outline-offset: 0.375rem;
}

.collection-tiles__photo {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 4 / 3;
    margin-bottom: var(--space-2);
    object-fit: cover;
    background: var(--color-meadow);
    border-radius: var(--radius-photo);
}

.collection-tiles__name {
    font-size: var(--font-size-lg);
    line-height: 1.2;
    overflow-wrap: anywhere;
    text-underline-offset: 0.2em;
}

.collection-tiles__count {
    color: var(--color-muted);
    font-size: var(--font-size-sm);
}

.collection-tiles__tile:hover .collection-tiles__name {
    text-decoration-line: underline;
}

@media (prefers-reduced-motion: no-preference) {
    .collection-tiles__tile {
        transition: transform var(--transition);
    }

    .collection-tiles__tile:hover {
        transform: rotate(-0.6deg);
    }
}

@media (min-width: 40rem) {
    .collection-tiles {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}
</style>
