import { Trash2 } from '@lucide/vue';
import { TooltipProvider } from 'reka-ui';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, type App, type VNode } from 'vue';
import { createI18n } from 'vue-i18n';
import BaseButton from './BaseButton.vue';
import BaseCard from './BaseCard.vue';
import IconButton from './IconButton.vue';
import PageHeader from './PageHeader.vue';
import PageSection from './PageSection.vue';

let app: App;

afterEach(() => {
    app.unmount();
    document.body.innerHTML = '';
});

function mount(render: () => VNode) {
    const host = document.body.appendChild(document.createElement('div'));
    app = createApp({ render: () => h(TooltipProvider, null, { default: render }) }).use(createI18n({ legacy: false, locale: 'en', messages: { en: { common: { saved: 'Saved' } } } }));
    app.mount(host);
    return host;
}

describe('an optional prop left out or given undefined', () => {
    it.each([[{}], [{ saved: undefined }]])('gives a button no « Saved » text: %o', (props) => {
        expect(mount(() => h(BaseButton, props, () => 'Save')).textContent).toBe('Save');
    });

    it('keeps the « Saved » text of saved: false, hidden', () => {
        const host = mount(() => h(BaseButton, { saved: false }, () => 'Save'));

        expect(host.querySelector('.button__saved')?.textContent).toContain('Saved');
        expect(host.querySelector('.button__saved--shown')).toBeNull();
    });

    it.each([[{}], [{ pressed: undefined }]])('gives an icon button no aria-pressed: %o', (props) => {
        const host = mount(() => h(IconButton, { icon: Trash2, label: 'Delete', ...props }));

        expect(host.querySelector('button')?.hasAttribute('aria-pressed')).toBe(false);
    });

    it.each([[{}], [{ count: undefined }], [{ count: null }]])('shows no counter on a card or a section: %o', (props) => {
        const host = mount(() => h('div', [h(BaseCard, { title: 'Card', ...props }), h(PageSection, { title: 'Section', ...props })]));

        expect(host.querySelector('.card__count, .page-section__count')).toBeNull();
    });

    it('shows a counter of 0', () => {
        const host = mount(() => h('div', [h(BaseCard, { title: 'Card', count: 0 }), h(PageSection, { title: 'Section', count: 0 })]));

        expect([...host.querySelectorAll('.card__count, .page-section__count')].map((count) => count.textContent)).toEqual(['0', '0']);
    });

    it('counts as false, and true when written bare', () => {
        const wrapping = (props: object) => mount(() => h(PageHeader, { title: 'Title', ...props })).querySelector('.page-header--wrapping') !== null;

        expect(wrapping({ wrapping: undefined })).toBe(false);
        app.unmount();
        document.body.innerHTML = '';
        expect(wrapping({ wrapping: '' })).toBe(true);
    });
});
