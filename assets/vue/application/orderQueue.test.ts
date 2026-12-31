import { describe, expect, it, vi } from 'vitest';
import { orderQueue } from './orderQueue.ts';
import { ref } from 'vue';

describe('orderQueue', () => {
    it('saves one after the other and keeps only the last answer', async () => {
        const requests = { hold: vi.fn(), publish: vi.fn(), refresh: vi.fn(async () => {}), save: vi.fn((ids: string[]) => Promise.resolve(ids)) };
        const target = ref<string[]>([]);
        const save = orderQueue(requests, target);

        const first = save(['a', 'b']);
        const last = save(['b', 'a']);
        await Promise.all([first, last]);

        expect(requests.publish).toHaveBeenCalledExactlyOnceWith(['b', 'a']);
        expect(target.value).toEqual(['b', 'a']);
    });

    it('reloads the server list after a refused order', async () => {
        const requests = { hold: vi.fn(), publish: vi.fn(), refresh: vi.fn(async () => {}), save: vi.fn().mockRejectedValue(new Error('refused')) };
        const save = orderQueue(requests, ref<string[]>([]));

        await expect(save(['a', 'b'])).rejects.toThrow('refused');
        expect(requests.refresh).toHaveBeenCalledOnce();
    });

    it('saves the next order after a failed one', async () => {
        const requests = { hold: vi.fn(), publish: vi.fn(), refresh: vi.fn(async () => {}), save: vi.fn((ids: string[]) => Promise.resolve(ids)) };
        requests.save.mockRejectedValueOnce(new Error('refused'));
        const save = orderQueue(requests, ref<string[]>([]));

        const first = save(['a', 'b']);
        const last = save(['b', 'a']);

        await expect(first).rejects.toThrow('refused');
        await last;
        expect(requests.publish).toHaveBeenCalledExactlyOnceWith(['b', 'a']);
    });
});
