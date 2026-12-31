import { createApp, h } from 'vue';
import '@fontsource/huninn/latin-ext-400.css';
import '@fontsource/huninn/latin-400.css';
import '@fontsource-variable/quicksand/wght.css';
import './styles/site/tokens.css';
import './styles/site/base.css';
import './styles/site/markdown.css';
import DraftBanner from './vue/presentation/site/components/layout/DraftBanner.vue';
import NotePage from './vue/presentation/site/pages/NotePage.vue';
import type { DraftLinks, NoteData } from './vue/domain/pageTypes.ts';

const root = document.getElementById('site') as HTMLElement;

const site = JSON.parse((document.getElementById('site-content') as HTMLElement).textContent) as NoteData;
const { draft, shop, note, admin } = root.dataset as DOMStringMap & DraftLinks;

createApp({
    render: () => [draft === undefined ? null : h(DraftBanner, { current: 'note', links: { shop, note, admin } }), h(NotePage, { site })],
}).mount(root);
