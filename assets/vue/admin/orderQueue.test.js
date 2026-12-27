import { describe, expect, it, vi } from 'vitest';
import { orderQueue } from './orderQueue.js';

describe('orderQueue', () => {
    it('saves one after the other and keeps only the last answer', async () => {
        const api = { hold: vi.fn(), publish: vi.fn(), put: vi.fn(async (url, { ids }) => ids) };
        const target = { value: null };
        const save = orderQueue(api, '/links', target);

        const first = save(['a', 'b']);
        const last = save(['b', 'a']);
        await Promise.all([first, last]);

        expect(api.publish).toHaveBeenCalledExactlyOnceWith('/links', ['b', 'a']);
        expect(target.value).toEqual(['b', 'a']);
    });
});
