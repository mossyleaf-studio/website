import { describe, expect, it } from 'vitest';
import { runBulk } from './runBulk.ts';

const items = [{ id: 'a', paid: true }, { id: 'b', paid: false }, { id: 'c', paid: true }, { id: 'd', paid: true }];
const skip = (item: { paid: boolean }) => (item.paid ? null : 'notPaid');

describe('runBulk', () => {
    it('calls one item after the other and counts done, skipped and refused', async () => {
        const calls: string[] = [];
        let running = 0;
        const perform = async (item: { id: string }) => {
            running += 1;
            expect(running).toBe(1);
            calls.push(item.id);
            await Promise.resolve();
            running -= 1;
            if (item.id !== 'a') throw new Error(`refused ${item.id}`);
        };
        const progress: number[][] = [];

        const outcome = await runBulk(items, { skip, perform }, (done, total) => { progress.push([done, total]); });

        expect(calls).toEqual(['a', 'c', 'd']);
        expect(outcome).toEqual({ done: 1, skipped: { notPaid: 1 }, failed: ['c', 'd'], reason: 'refused c' });
        expect(progress).toEqual([[1, 3], [2, 3], [3, 3]]);
    });

    it('reports a clean run', async () => {
        const outcome = await runBulk(items.slice(0, 1), { perform: async () => {} });
        expect(outcome).toEqual({ done: 1, skipped: {}, failed: [], reason: null });
    });
});
