<script setup lang="ts">
import type { Art } from '../../../../domain/pageTypes.ts';
import WashiTape from '../shared/WashiTape.vue';

defineProps<{ artwork: Art }>();
</script>

<template>
    <figure class="featured">
        <WashiTape class="featured__tape featured__tape--left" tone="leaf" />
        <WashiTape class="featured__tape featured__tape--right" tone="blossom" />
        <img class="featured__art" :src="artwork.url" :alt="artwork.alt" :width="artwork.width" :height="artwork.height" fetchpriority="high" />
    </figure>
</template>

<style scoped>
.featured {
    position: relative;
    padding: var(--space-3);
    background: var(--color-fur);
    border: 0.0625rem solid var(--color-edge);
    box-shadow: 0 0.0625rem 0.125rem var(--color-shadow), 0 1rem 2rem -1rem var(--color-shadow);
}

.featured__art {
    width: 100%;
    height: auto;
}

.featured__tape {
    position: absolute;
    top: -0.5rem;
    z-index: 1;
}

.featured__tape--left {
    left: -1.25rem;
    rotate: -35deg;
}

.featured__tape--right {
    right: -1.25rem;
    rotate: 35deg;
}
</style>
