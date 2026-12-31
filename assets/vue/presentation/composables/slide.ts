import { nextTick } from 'vue';

export async function slideThrough(scope: Element | null | undefined, change: () => void, movers: () => Iterable<HTMLElement>, arriving = 0) {
    const places = new Map([...movers()].map((element) => [element, element.getBoundingClientRect()]));
    change();
    await nextTick();
    const moved = [...movers()];
    for (const element of moved) {
        delete element.dataset['sliding'];
        element.style.transition = 'none';
        element.style.translate = '';
    }
    const shifts = moved.map((element): [number, number] => {
        const was = places.get(element);
        if (was === undefined) return [0, arriving];
        const now = element.getBoundingClientRect();
        return [was.left - now.left, was.top - now.top];
    });
    const still = ([x, y]: [number, number]) => !x && !y;
    const offsetOf = (shift: [number, number]) => (still(shift) ? '' : `${String(shift[0])}px ${String(shift[1])}px`);
    moved.forEach((element, index) => { element.style.translate = offsetOf(shifts[index] ?? [0, 0]); });
    scope?.getBoundingClientRect();
    moved.forEach((element, index) => {
        element.style.transition = '';
        if (still(shifts[index] ?? [0, 0])) return;
        element.dataset['sliding'] = '';
        element.style.translate = '';
    });
}

export function stillSliding(elements: Iterable<HTMLElement>) {
    for (const element of elements) {
        delete element.dataset['sliding'];
        element.style.translate = '';
    }
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
