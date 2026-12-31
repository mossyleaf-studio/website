import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick, ref, type App, type VNode } from 'vue';
import { createI18n } from 'vue-i18n';
import { resetToastsForTests, useToast } from '../../application/useToast.ts';
import BaseButton from './BaseButton.vue';
import BaseCheckbox from './BaseCheckbox.vue';
import BaseModal from './BaseModal.vue';
import Notice from './Notice.vue';
import StatusBadge from './StatusBadge.vue';
import ToastHost from './ToastHost.vue';

let app: App;

afterEach(() => {
    app.unmount();
    document.body.innerHTML = '';
    resetToastsForTests();
});

function mount(render: () => VNode | VNode[]) {
    const host = document.body.appendChild(document.createElement('div'));
    app = createApp({ render }).use(createI18n({ legacy: false, locale: 'en', messages: { en: { common: { saved: 'Saved', close: 'Close' }, ui: { toast: { label: 'Notification' } } } } }));
    app.mount(host);
    return host;
}

const one = (selector: string) => document.querySelector<HTMLElement>(selector);
function get(selector: string) {
    const found = one(selector);
    if (!found) throw new Error(`Nothing matches ${selector}`);
    return found;
}

describe('BaseButton', () => {
    it('keeps its label under the spinner and ignores the click while loading', () => {
        const click = vi.fn();
        mount(() => h(BaseButton, { loading: true, onClick: click }, () => 'Save'));
        get('button').click();
        expect(get('.button__label').textContent).toBe('Save');
        expect(get('button').getAttribute('aria-busy')).toBe('true');
        expect(one('.button__spinner')).not.toBeNull();
        expect(click).not.toHaveBeenCalled();
    });

    it('shows the tick in place of the label once saved', async () => {
        const saved = ref(false);
        mount(() => h(BaseButton, { saved: saved.value, disabled: true }, () => 'Save'));
        expect(one('.button__saved--shown')).toBeNull();
        saved.value = true;
        await nextTick();
        expect(get('.button__saved--shown').textContent).toContain('Saved');
        expect(one('.button__label--replaced')).not.toBeNull();
        expect(one('button.button--saved')).not.toBeNull();
    });

    it('draws a trash for a deletion', () => {
        mount(() => h(BaseButton, { variant: 'delete' }, () => 'Delete'));
        expect(one('.button--delete svg.lucide-trash-2')).not.toBeNull();
    });
});

describe('StatusBadge', () => {
    it.each([['neutral', 'circle'], ['warning', 'clock'], ['danger', 'triangle-alert'], ['success', 'check']] as const)('draws one decorative icon for %s', (tone, icon) => {
        mount(() => h(StatusBadge, { tone }, () => 'State'));
        expect(document.querySelectorAll('.status-badge svg')).toHaveLength(1);
        expect(get(`.status-badge svg.lucide-${icon}`).getAttribute('aria-hidden')).toBe('true');
    });
});

describe('BaseCheckbox', () => {
    it('shows one sign in each of its three states', async () => {
        const state = ref<boolean | 'indeterminate'>(false);
        mount(() => h(BaseCheckbox, { modelValue: state.value }));
        for (const [value, aria, sign] of [[false, 'false', 'check'], ['indeterminate', 'mixed', 'minus'], [true, 'true', 'check'], [false, 'false', 'check']] as const) {
            state.value = value;
            await nextTick();
            expect(get('[role="checkbox"]').getAttribute('aria-checked')).toBe(aria);
            expect(document.querySelectorAll('.checkbox svg')).toHaveLength(1);
            expect(one(`.checkbox svg.lucide-${sign}`)).not.toBeNull();
        }
    });
});

describe('Notice', () => {
    it('shows its action only when one is given', () => {
        mount(() => [h(Notice, { tone: 'danger' }, { default: () => 'Refused' }), h(Notice, { tone: 'success' }, { default: () => 'Done', action: () => h('a', 'See') })]);
        expect(document.querySelectorAll('.notice__icon')).toHaveLength(2);
        expect(document.querySelectorAll('.notice__action')).toHaveLength(1);
        expect(get('.notice--success .notice__action').textContent).toBe('See');
    });
});

describe('ToastHost', () => {
    it('gives the focus back to the control used before, also when other messages remain', async () => {
        mount(() => h(ToastHost));
        const before = document.body.appendChild(document.createElement('button'));
        before.focus();
        useToast().error('One');
        useToast().error('Two');
        await vi.waitFor(() => expect(document.querySelectorAll('.toast__close')).toHaveLength(2));
        const close = get('.toast__close');
        close.focus();
        close.click();
        await vi.waitFor(() => expect(document.activeElement).toBe(before));
        await vi.waitFor(() => expect(useToast().toasts).toHaveLength(1));
    });

    it('closes over an open dialog, which stays open', async () => {
        const changed = vi.fn();
        mount(() => [h(BaseModal, { open: true, title: 'Ship', 'onUpdate:open': changed }, () => h('input')), h(ToastHost)]);
        useToast().error('Refused');
        await vi.waitFor(() => expect(one('.toast__close')).not.toBeNull());
        await new Promise((resolve) => setTimeout(resolve, 10));
        get('.toast__close').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse' }));
        get('.toast__close').click();
        await vi.waitFor(() => expect(useToast().toasts).toHaveLength(0));
        expect(changed).not.toHaveBeenCalled();
    });
});
