import { nextTick } from 'vue';

export async function slideThrough(scope, change, movers, arriving = 0) {
    const places = new Map([...movers()].map((element) => [element, element.getBoundingClientRect()]));
    change();
    await nextTick();
    const moved = [...movers()];
    for (const element of moved) {
        delete element.dataset.sliding;
        element.style.transition = 'none';
        element.style.translate = '';
    }
    const shifts = moved.map((element) => {
        const was = places.get(element);
        if (was === undefined) return [0, arriving];
        const now = element.getBoundingClientRect();
        return [(was.left ?? 0) - (now.left ?? 0), was.top - now.top];
    });
    const still = ([x, y]) => !x && !y;
    moved.forEach((element, index) => { element.style.translate = still(shifts[index]) ? '' : `${shifts[index][0]}px ${shifts[index][1]}px`; });
    scope?.getBoundingClientRect();
    moved.forEach((element, index) => {
        element.style.transition = '';
        if (still(shifts[index])) return;
        element.dataset.sliding = '';
        element.style.translate = '';
    });
}

export function stillSliding(elements) {
    for (const element of elements) {
        delete element.dataset.sliding;
        element.style.translate = '';
    }
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
