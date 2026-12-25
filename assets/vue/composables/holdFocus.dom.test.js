import { afterEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, ref, withDirectives } from 'vue';
import { holdFocus, vKeepFocus } from './holdFocus.js';

const byId = (id) => document.getElementById(id);
const ROWS = '<button id="add">Add</button><ul><li id="one"><button id="edit-one">Edit</button><button id="delete-one">Delete</button></li><li id="two"><button id="edit-two">Edit</button><button id="delete-two">Delete</button></li></ul>';

function lose(html, id, change) {
    document.body.innerHTML = html;
    byId(id).focus();
    const giveBack = holdFocus(byId(id));
    change();
    document.activeElement?.blur();
    giveBack();
    return document.activeElement.id;
}

afterEach(() => { document.body.innerHTML = ''; });

describe('holdFocus', () => {
    it('goes to the same button of the next row when its row is gone', () => {
        expect(lose(ROWS, 'delete-one', () => byId('one').remove())).toBe('delete-two');
    });

    it('goes to the row before when the last one is gone, then to what stands around the list', () => {
        expect(lose(ROWS, 'delete-two', () => byId('two').remove())).toBe('delete-one');
        expect(lose(ROWS, 'delete-one', () => document.querySelector('ul').remove())).toBe('add');
    });

    it('goes to the control that took the place of the one used', () => {
        expect(lose('<div><button id="retry">Try again</button></div>', 'retry', () => { document.querySelector('div').innerHTML = '<input id="search">'; })).toBe('search');
    });

    it('skips what the keyboard cannot reach', () => {
        expect(lose('<p><button id="gone">Remove</button><button disabled>Off</button><input tabindex="-1"><button id="next">Add</button></p>', 'gone', () => byId('gone').remove())).toBe('next');
    });

    it('leaves the focus where the user has put it', () => {
        document.body.innerHTML = ROWS;
        const giveBack = holdFocus(byId('delete-one'));
        byId('add').focus();
        giveBack();
        expect(document.activeElement.id).toBe('add');
    });

    it('never leaves the pop-in of the control', () => {
        expect(lose(`${ROWS}<div role="dialog"><button id="confirm">Delete</button></div>`, 'confirm', () => document.querySelector('[role="dialog"]').remove())).toBe('');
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
        expect(document.activeElement.id).toBe('save');
    });
});
