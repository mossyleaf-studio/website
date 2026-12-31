import { expect, it, vi } from 'vitest';
import { ignoreUnavailable } from './unavailableClick.ts';

it.each([[true, 0], [false, 1]])('a button that is unavailable (%s) runs its action and submits its form %i time', (unavailable, times) => {
    document.body.innerHTML = '<form><button type="submit">Save</button></form>';
    const [act, submit] = [vi.fn(), vi.fn((event: Event) => { event.preventDefault(); })];
    const button = document.querySelector('button') ?? expect.fail('No button.');
    button.addEventListener('click', (event) => ignoreUnavailable(event, unavailable), true);
    button.addEventListener('click', act);
    document.querySelector('form')?.addEventListener('submit', submit);
    button.click();
    expect(act).toHaveBeenCalledTimes(times);
    expect(submit).toHaveBeenCalledTimes(times);
});
