import { describe, expect, it } from 'vitest';
import { planBulk } from './bulk.ts';

const items = [{ id: 'a', paid: true }, { id: 'b', paid: false }, { id: 'c', paid: true }, { id: 'd', paid: true }];
const skip = (item: { paid: boolean }) => (item.paid ? null : 'notPaid');

describe('planBulk', () => {
    it('keeps the items the action applies to and counts the others by reason', () => {
        const plan = planBulk(items, skip);
        expect(plan.targets.map((item) => item.id)).toEqual(['a', 'c', 'd']);
        expect(plan.skipped).toEqual({ notPaid: 1 });
    });

    it('applies to everything without a skip rule', () => {
        expect(planBulk(items).targets).toHaveLength(4);
    });
});
