import { nextTick } from 'vue';

const POP_IN = '[role="dialog"], [role="alertdialog"]';
const CONTROLS = ':is(a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]):not([tabindex="-1"])';

const usable = (control: HTMLElement) => !control.matches(':disabled') && !control.closest('[hidden], [inert], [aria-hidden="true"]') && control.checkVisibility();

const controlsIn = (block: Element) => [...block.querySelectorAll<HTMLElement>(CONTROLS)];

export function holdFocus(element: HTMLElement) {
    const places: { block: Element; position: number }[] = [];
    for (let block = element.parentElement; block; block = block.parentElement) {
        places.push({ block, position: controlsIn(block).indexOf(element) });
        if (block.matches(POP_IN)) break;
    }

    return (leaving?: Node | null) => {
        const active = document.activeElement;
        if (active && active !== document.body && !leaving?.contains(active)) return;
        if (element.isConnected && usable(element)) {
            element.focus();
            return;
        }
        const stays = (control: HTMLElement) => usable(control) && !leaving?.contains(control);
        for (const { block, position } of places) {
            if (!block.isConnected) continue;
            const controls = controlsIn(block);
            const next = controls.slice(position).find(stays) ?? controls.slice(0, position).findLast(stays);
            if (next) {
                next.focus();
                return;
            }
        }
    };
}

export const vKeepFocus = {
    beforeUnmount(element: HTMLElement) {
        if (document.activeElement !== element) return;
        const target = document.getElementById(element.dataset['focusAfter'] ?? '');
        void nextTick(target ? () => { target.focus({ preventScroll: true }); } : holdFocus(element));
    },
};
