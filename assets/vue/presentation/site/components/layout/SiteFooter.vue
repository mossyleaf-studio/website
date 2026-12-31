<script setup lang="ts">
import type { FooterLink, LegalRef, NavigationEntry } from '../../../../domain/pageTypes.ts';
import { relOf } from '../../../../domain/links.ts';
import { computed } from 'vue';

const props = withDefaults(defineProps<{ studioName: string; intro: string; links: FooterLink[]; legal?: LegalRef[]; navigation: NavigationEntry[] }>(), { legal: () => [] });

const year = new Date().getFullYear();
const lists = computed(() => props.navigation.filter((entry) => entry.children));
const pages = computed(() => props.navigation.filter((entry) => !entry.children && entry.key !== 'home'));
</script>

<template>
    <footer class="site-footer">
        <div class="site-footer__inner">
            <div class="site-footer__columns">
                <div class="site-footer__studio">
                    <h2 class="site-footer__name">{{ studioName }}</h2>
                    <p class="site-footer__intro">{{ intro }}</p>
                </div>
                <ul v-for="entry in lists" :key="entry.key" class="site-footer__list" :aria-label="$t(`nav.${entry.key}`)" v-bind="{ ['data-footer-' + entry.key]: '' }">
                    <li v-if="entry.key === 'categories'">
                        <a class="site-footer__link" :href="entry.url">{{ $t('nav.shop') }}</a>
                    </li>
                    <li v-for="child in entry.children" :key="child.key">
                        <a class="site-footer__link" :href="child.url">{{ child.label }}<template v-if="child.hidden">{{ ' ' }}<span class="site-footer__hidden">{{ $t('product.hidden') }}</span></template></a>
                    </li>
                </ul>
                <div>
                    <ul class="site-footer__list" :aria-label="$t('footer.pages')" data-footer-pages>
                        <li v-for="entry in pages" :key="entry.key">
                            <a class="site-footer__link" :href="entry.url">{{ $t(`nav.${entry.key}`) }}</a>
                        </li>
                    </ul>
                    <nav v-if="links.length" :aria-label="$t('footer.links')" data-links>
                        <ul class="site-footer__list">
                            <li v-for="link in links" :key="link.id">
                                <a class="site-footer__link" :href="link.url" :rel="relOf(link.url)">{{ link.title }}</a>
                            </li>
                        </ul>
                    </nav>
                </div>
            </div>
            <div class="site-footer__base">
                <p class="site-footer__copyright">{{ $t('footer.copyright', { year, studio: studioName }) }}</p>
                <nav v-if="legal.length" :aria-label="$t('legal.footer')" data-legal>
                    <ul class="site-footer__legal">
                        <li v-for="page in legal" :key="page.kind">
                            <a class="site-footer__link" :href="page.url">{{ $t(`legal.title.${page.kind}`) }}</a>
                        </li>
                    </ul>
                </nav>
            </div>
        </div>
    </footer>
</template>

<style scoped>
.site-footer {
    color: var(--color-ink);
    background: url('../../../../../styles/site/paper/tooth.svg') 0 0 / 20rem 20rem, var(--color-bark);
    overflow-wrap: anywhere;
}

.site-footer__inner {
    max-width: calc(var(--page) + 2 * var(--page-gutter));
    margin-inline: auto;
    padding: var(--space-6) var(--page-gutter) var(--space-2);
}

.site-footer__columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--space-5) var(--space-6);
}

.site-footer__studio {
    display: grid;
    gap: var(--space-2);
    max-width: 30rem;
}

.site-footer__name {
    font-family: var(--font-display);
    font-weight: var(--font-display-weight);
    font-size: 1.9rem;
    line-height: 1.1;
}

.site-footer__intro {
    font-size: var(--font-size-sm);
    line-height: 1.4;
}

.site-footer__list {
    font-size: var(--font-size-sm);
}

.site-footer__link {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: var(--space-2);
    min-height: var(--tap);
    min-width: var(--tap);
    text-decoration: none;
    text-underline-offset: 0.25em;
}

.site-footer__link:hover,
.site-footer__link:focus-visible {
    text-decoration: underline;
}

.site-footer__link:focus-visible {
    outline-color: var(--color-ink);
}

.site-footer__hidden {
    font-size: var(--font-size-xs);
}

.site-footer__base {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    column-gap: var(--space-6);
    margin-top: var(--space-4);
    padding-top: var(--space-1);
    border-top: 0.0625rem solid color-mix(in oklch, var(--color-ink) 65%, var(--color-bark));
}

.site-footer__legal {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-5);
    font-size: var(--font-size-sm);
}

.site-footer__copyright {
    padding-block: var(--space-2);
    font-size: var(--font-size-xs);
}

@media (min-width: 40rem) {
    .site-footer__columns {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .site-footer__studio {
        grid-column: 1 / -1;
    }
}

@media (min-width: 56rem) {
    .site-footer__columns {
        display: flex;
    }

    .site-footer__columns > * {
        flex: 1 1 0;
        min-width: 0;
    }

    .site-footer__columns > .site-footer__studio {
        flex-grow: 2;
    }
}
</style>
