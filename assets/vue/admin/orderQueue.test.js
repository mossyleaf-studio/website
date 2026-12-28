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

    it('reloads the server list after a refused order', async () => {
        const api = { hold: vi.fn(), publish: vi.fn(), refresh: vi.fn(async () => {}), put: vi.fn().mockRejectedValue(new Error('refused')) };
        const save = orderQueue(api, '/links', { value: null });

        await expect(save(['a', 'b'])).rejects.toThrow('refused');
        expect(api.refresh).toHaveBeenCalledExactlyOnceWith('/links');
    });

    it('saves the next order after a failed one', async () => {
        const api = { hold: vi.fn(), publish: vi.fn(), put: vi.fn(async (url, { ids }) => ids) };
        api.put.mockRejectedValueOnce(new Error('refused'));
        const save = orderQueue(api, '/links', { value: null });

        const first = save(['a', 'b']);
        const last = save(['b', 'a']);

        await expect(first).rejects.toThrow('refused');
        await last;
        expect(api.publish).toHaveBeenCalledExactlyOnceWith('/links', ['b', 'a']);
    });
});
