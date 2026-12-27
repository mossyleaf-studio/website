import { nextTick } from 'vue';

export async function slideThrough(scope, change, movers, arriving = 0) {
    const tops = new Map([...movers()].map((element) => [element, element.getBoundingClientRect().top]));
    change();
    await nextTick();
    const moved = [...movers()];
    for (const element of moved) {
        delete element.dataset.sliding;
        element.style.transition = 'none';
        element.style.translate = '';
    }
    const shifts = moved.map((element) => {
        const was = tops.get(element);
        return was === undefined ? arriving : was - element.getBoundingClientRect().top;
    });
    moved.forEach((element, index) => { element.style.translate = shifts[index] ? `0 ${shifts[index]}px` : ''; });
    scope?.getBoundingClientRect();
    moved.forEach((element, index) => {
        element.style.transition = '';
        if (!shifts[index]) return;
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
