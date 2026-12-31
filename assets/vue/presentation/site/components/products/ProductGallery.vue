<script setup lang="ts">
import type { Picture } from '../../../../domain/salesTypes.ts';
import { computed, ref } from 'vue';
import TapeLabel from '../shared/TapeLabel.vue';

const props = withDefaults(defineProps<{ photos: Picture[]; soldOut?: boolean }>(), { soldOut: false });

const shown = ref(0);
const cover = computed(() => props.photos[shown.value] ?? null);
</script>

<template>
    <component :is="photos.length ? 'section' : 'div'" class="product-gallery" :aria-label="photos.length ? $t('product.photos') : undefined" :data-test="photos.length ? 'product-gallery' : undefined">
        <div class="product-gallery__frame">
            <img
                v-if="cover"
                :key="cover.src"
                class="product-gallery__cover"
                :src="cover.src"
                :srcset="cover.srcset"
                sizes="(min-width: 56rem) 50vw, 100vw"
                :alt="cover.alt"
                :width="cover.width"
                :height="cover.height"
                fetchpriority="high"
            />
            <div v-else class="product-gallery__blank" data-test="gallery-blank"></div>
            <TapeLabel v-if="soldOut" class="product-gallery__tape" tone="blossom">{{ $t('product.soldOut') }}</TapeLabel>
        </div>
        <ul v-if="photos.length > 1" class="product-gallery__thumbs">
            <li v-for="(photo, index) in photos" :key="photo.src">
                <button
                    :class="['product-gallery__thumb', { 'product-gallery__thumb--shown': index === shown }]"
                    type="button"
                    :aria-pressed="index === shown"
                    :aria-label="$t('product.photo', { number: index + 1, count: photos.length })"
                    data-test="gallery-thumb"
                    @click="shown = index"
                >
                    <img class="product-gallery__thumb-photo" :src="photo.src" alt="" :width="photo.width" :height="photo.height" loading="lazy" />
                </button>
            </li>
        </ul>
    </component>
</template>

<style scoped>
.product-gallery {
    display: grid;
    gap: var(--space-4);
    align-content: start;
}

.product-gallery__frame {
    position: relative;
}

.product-gallery__cover,
.product-gallery__blank {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: var(--radius-photo);
}

.product-gallery__blank {
    background: var(--color-meadow);
}

.product-gallery__tape {
    position: absolute;
    top: var(--space-4);
    left: calc(-1 * var(--space-2));
}

.product-gallery__thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
}

.product-gallery__thumb {
    display: block;
    width: 4.5rem;
    padding: 0.1875rem;
    background: transparent;
    border: 0.0625rem solid var(--color-edge);
    border-radius: var(--radius-photo);
    cursor: pointer;
}

.product-gallery__thumb:hover {
    border-color: var(--color-ink);
}

.product-gallery__thumb--shown {
    border: var(--border-strong);
    padding: 0.125rem;
}

.product-gallery__thumb-photo {
    width: 100%;
    height: auto;
    aspect-ratio: 1;
    object-fit: cover;
    border-radius: calc(var(--radius-photo) - 0.25rem);
}

@media (min-width: 56rem) {
    .product-gallery__thumbs {
        padding-right: 3.5rem;
    }
}
</style>
