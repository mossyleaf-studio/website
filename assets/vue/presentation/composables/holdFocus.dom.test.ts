import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, withDirectives } from 'vue';
import { holdFocus, vKeepFocus } from './holdFocus.ts';

const byId = (id: string) => document.getElementById(id) ?? expect.fail(`No #${id}.`);
const ROWS = '<button id="add">Add</button><ul><li id="one"><button id="edit-one">Edit</button><button id="delete-one">Delete</button></li><li id="two"><button id="edit-two">Edit</button><button id="delete-two">Delete</button></li></ul>';

function lose(html: string, id: string, change: () => void) {
    document.body.innerHTML = html;
    byId(id).focus();
    const giveBack = holdFocus(byId(id));
    change();
    (document.activeElement as HTMLElement | null)?.blur();
    giveBack();
    return document.activeElement?.id;
}

afterEach(() => { document.body.innerHTML = ''; });

describe('holdFocus', () => {
    it('goes to the same button of the next row when its row is gone', () => {
        expect(lose(ROWS, 'delete-one', () => byId('one').remove())).toBe('delete-two');
    });

    it('goes to the row before when the last one is gone, then to what stands around the list', () => {
        expect(lose(ROWS, 'delete-two', () => byId('two').remove())).toBe('delete-one');
        expect(lose(ROWS, 'delete-one', () => document.querySelector('ul')?.remove())).toBe('add');
    });

    it('goes to the control that took the place of the one used', () => {
        expect(lose('<div><button id="retry">Try again</button></div>', 'retry', () => { byId('retry').outerHTML = '<input id="search">'; })).toBe('search');
    });

    it('skips what the keyboard cannot reach', () => {
        expect(lose('<p><button id="gone">Remove</button><button disabled>Off</button><input tabindex="-1"><button id="next">Add</button></p>', 'gone', () => byId('gone').remove())).toBe('next');
    });

    it('leaves the focus where the user has put it', () => {
        document.body.innerHTML = ROWS;
        const giveBack = holdFocus(byId('delete-one'));
        byId('add').focus();
        giveBack();
        expect(document.activeElement?.id).toBe('add');
    });

    it('goes back to the control used, even one the keyboard only reaches by script or after one appeared before it', () => {
        expect(lose('<main id="main" tabindex="-1"><button>Add</button></main>', 'main', () => {})).toBe('main');
        expect(lose('<p><button id="used">Edit</button></p>', 'used', () => byId('used').insertAdjacentHTML('beforebegin', '<button>New</button>'))).toBe('used');
    });

    it('never goes to a control of what is leaving', () => {
        document.body.innerHTML = '<p><button id="gone">Remove</button><ol><li><button>Close</button></li></ol><button id="next">Add</button></p>';
        const giveBack = holdFocus(byId('gone'));
        byId('gone').remove();
        giveBack(document.querySelector('ol'));
        expect(document.activeElement?.id).toBe('next');
    });

    it('never leaves the pop-in of the control', () => {
        expect(lose(`${ROWS}<div role="dialog"><button id="confirm">Delete</button></div>`, 'confirm', () => document.querySelector('[role="dialog"]')?.remove())).toBe('');
    });
});

describe('vKeepFocus', () => {
    it('hands the focus over when the focused control is unmounted', async () => {
        document.body.innerHTML = '<div id="app"></div>';
        const shown = ref(true);
        createApp({ render: () => h('p', [shown.value ? withDirectives(h('button', { id: 'cancel' }), [[vKeepFocus]]) : null, h('button', { id: 'save' })]) }).mount('#app');
        byId('cancel').focus();
        shown.value = false;
        await nextTick();
        await nextTick();
        expect(document.activeElement?.id).toBe('save');
    });
});

it('sends the focus of a removed button where the button says, unless the user has moved on', async () => {
    const shown = ref(true);
    const root = document.body.appendChild(document.createElement('div'));
    document.body.insertAdjacentHTML('beforeend', '<main id="main" tabindex="-1"></main><button id="other">Other</button>');
    const app = createApp({ render: () => h('div', [h('button', { id: 'before' }), shown.value ? withDirectives(h('button', { id: 'retry', 'data-focus-after': 'main' }), [[vKeepFocus]]) : null]) });
    app.mount(root);
    const remove = async (focused: string) => {
        shown.value = true;
        await nextTick();
        byId(focused).focus();
        shown.value = false;
        await nextTick();
        await nextTick();
        return document.activeElement?.id;
    };

    expect(await remove('retry')).toBe('main');
    expect(await remove('other')).toBe('other');
    app.unmount();
});
