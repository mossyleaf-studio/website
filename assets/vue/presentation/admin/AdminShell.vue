<script setup lang="ts">
import { CalendarDays, ExternalLink, Image, Scale, Link2, Package, ShoppingBag, Truck, Type } from '@lucide/vue';
import { ConfigProvider, TooltipProvider } from 'reka-ui';
import { nextTick, useTemplateRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import ToastHost from '../ui/ToastHost.vue';
import AccountMenu from './components/layout/AccountMenu.vue';
import PublishBar from './components/publication/PublishBar.vue';
import { intlLocale } from '../../i18n/locale.ts';

const { t } = useI18n();

const menu = useTemplateRef<HTMLElement>('menu');
const main = useTemplateRef<HTMLElement>('main');
const route = useRoute();

function revealActiveLink() {
    const active = menu.value?.querySelector('.router-link-active');
    if (!menu.value || !active || menu.value.scrollWidth <= menu.value.clientWidth) return;
    const link = active.getBoundingClientRect();
    menu.value.scrollLeft += link.left - menu.value.getBoundingClientRect().left - (menu.value.clientWidth - link.width) / 2;
}

function revealFocusedLink({ target }: Event) {
    if (target instanceof Element && target.matches(':focus-visible')) target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

watch(
    () => route.name,
    async () => {
        await nextTick();
        revealActiveLink();
    },
    { immediate: true, flush: 'post' },
);

useRouter().afterEach(async (to, from) => {
    if (!from.matched.length || to.path === from.path) return;
    await nextTick();
    if (!menu.value?.contains(document.activeElement)) main.value?.focus({ preventScroll: true });
});

const GROUPS = [
    {
        name: 'shop',
        sections: [
            { name: 'orders', icon: ShoppingBag },
            { name: 'products', icon: Package },
            { name: 'conventions', icon: CalendarDays },
            { name: 'settings', icon: Truck },
        ],
    },
    {
        name: 'site',
        sections: [
            { name: 'texts', icon: Type },
            { name: 'links', icon: Link2 },
            { name: 'images', icon: Image },
            { name: 'legal', icon: Scale },
        ],
    },
];
</script>

<template>
    <ConfigProvider :locale="intlLocale()">
        <TooltipProvider :delay-duration="300">
            <div class="admin">
                <PublishBar />
                <div class="admin__frame">
                    <aside class="admin__sidebar">
                        <RouterLink class="admin__brand" to="/">mossyleaf.studio</RouterLink>
                        <nav ref="menu" class="admin__menu" :aria-label="t('admin.nav.label')" @focusin="revealFocusedLink">
                            <div v-for="group in GROUPS" :key="group.name" class="admin__group">
                                <p :id="`admin-group-${group.name}`" class="admin__group-label">{{ t(`admin.nav.groups.${group.name}`) }}</p>
                                <ul class="admin__links" :aria-labelledby="`admin-group-${group.name}`">
                                    <li v-for="section in group.sections" :key="section.name">
                                        <RouterLink v-slot="{ href, navigate, isActive }" :to="{ name: section.name }" custom>
                                            <a :href="href" :class="['admin__link', { 'router-link-active': isActive }]" :aria-current="isActive ? 'page' : undefined" @click="navigate">
                                                <component :is="section.icon" class="admin__icon" size="1.125rem" :stroke-width="1.75" aria-hidden="true" />
                                                {{ t(`admin.nav.${section.name}`) }}
                                            </a>
                                        </RouterLink>
                                    </li>
                                </ul>
                            </div>
                        </nav>
                        <div class="admin__foot">
                            <a class="admin__link admin__site" href="/" target="_blank" rel="noopener">
                                <ExternalLink class="admin__icon" size="1.125rem" :stroke-width="1.75" aria-hidden="true" />
                                <span class="admin__site-label">{{ t('admin.nav.site') }}</span>
                            </a>
                            <AccountMenu />
                        </div>
                    </aside>
                    <main id="main" ref="main" class="admin__main" tabindex="-1">
                        <div class="admin__page">
                            <RouterView />
                        </div>
                        <div id="opening-column" class="admin__aside" />
                    </main>
                </div>
            </div>
            <ToastHost />
        </TooltipProvider>
    </ConfigProvider>
</template>

<style scoped>
.admin { display: flex; flex-direction: column; min-height: 100vh; }

.admin__frame {
    display: grid;
    flex: 1;
    grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
}

.admin__sidebar {
    position: sticky;
    top: var(--publish-bar-height);
    height: calc(100vh - var(--publish-bar-height));
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    padding: var(--space-6) var(--space-4);
    background: var(--color-sidebar);
    border-right: 0.0625rem solid var(--color-border);
}

.admin__brand {
    padding: 0 var(--space-3);
    font-family: var(--font-display);
    font-size: var(--font-size-2xl);
    line-height: 1;
    color: var(--color-ink);
    text-decoration: none;
    white-space: nowrap;
}

.admin__menu { display: flex; flex: 1; flex-direction: column; gap: var(--space-4); min-height: 0; overflow-y: auto; }
.admin__group { display: flex; flex-direction: column; gap: var(--space-1); }
.admin__group-label { padding: 0 var(--space-3); color: var(--color-subtle); font-size: var(--font-size-xs); font-weight: 600; letter-spacing: var(--tracking-caps); text-transform: uppercase; }
.admin__links { display: flex; flex-direction: column; gap: var(--space-1); margin: 0; padding: 0; list-style: none; }

.admin__link {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 2rem;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius);
    font-weight: 500;
    color: var(--color-muted);
    text-decoration: none;
    white-space: nowrap;
    transition: color var(--transition), background var(--transition);
}

.admin__link:hover { color: var(--color-ink); background: var(--color-bg); }

.admin__link:focus-visible { outline-offset: -0.125rem; }

.admin__link.router-link-active {
    color: var(--color-ink);
    background: var(--color-accent-soft);
}

.admin__icon { flex-shrink: 0; color: var(--color-subtle); transition: color var(--transition); }
.admin__link:hover .admin__icon { color: var(--color-ink); }
.admin__link.router-link-active .admin__icon { color: var(--color-accent); }

.admin__foot { display: flex; flex-direction: column; gap: var(--space-2); }

.admin__main {
    outline: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    min-width: 0;
    overflow-x: clip;
    padding: var(--space-6) var(--space-7);
}

.admin__page { min-width: 0; }

@media (min-width: 90rem) {
    .admin__main {
        grid-template-columns: minmax(0, 1fr) auto;
    }
}

@media (max-width: 53.75rem) {
    .admin__frame { grid-template-columns: minmax(0, 1fr); align-content: start; }

    .admin__sidebar {
        position: static;
        height: auto;
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--space-2) var(--space-3);
        padding: var(--space-3) var(--space-4) 0;
        border-right: none;
        border-bottom: 0.0625rem solid var(--color-border);
    }

    .admin__menu { grid-column: 1 / -1; grid-row: 2; flex-direction: row; gap: var(--space-1); min-width: 0; overflow-x: auto; overflow-y: visible; scrollbar-width: none; }
    .admin__group,
    .admin__links { flex-direction: row; }
    .admin__group-label { display: none; }
    .admin__link { padding: var(--space-1) var(--space-2); }
    .admin__foot { grid-column: 2; grid-row: 1; flex-direction: row; align-items: center; }
    .admin__main { padding: var(--space-4); }
}

@media (max-width: 30rem) {
    .admin__site-label {
        position: absolute;
        width: 0.0625rem;
        height: 0.0625rem;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
}
</style>

<style>
html:has(.admin) { scroll-padding-top: calc(var(--publish-bar-height) + var(--space-2)); }
html:has(.admin .selection-bar) { scroll-padding-bottom: calc(var(--selection-bar-size, var(--selection-bar-height)) + 2 * var(--space-4) + env(safe-area-inset-bottom)); }
</style>
