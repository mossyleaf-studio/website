import { describe, expect, it } from 'vitest';
import { bulkMessage } from './bulkMessage.ts';

describe('bulkMessage', () => {
    const t = (key: string, named?: Record<string, unknown>, count?: number) => `${key}:${JSON.stringify(named)}:${count}`;

    it('says how many were done, skipped and why, and refused with the first reason', () => {
        expect(bulkMessage(t, 'done.key', { done: 2, skipped: { notPaid: 1, retired: 2 }, failed: ['c'], reason: 'No.' })).toBe(
            'done.key:{"count":2}:2 admin.bulk.skipped.notPaid:{"count":1}:1 admin.bulk.skipped.retired:{"count":2}:2 admin.bulk.failed:{"count":1,"reason":"No."}:1',
        );
    });

    it('leaves out what did not happen', () => {
        expect(bulkMessage(t, 'done.key', { done: 3, skipped: {}, failed: [], reason: null })).toBe('done.key:{"count":3}:3');
        expect(bulkMessage(t, 'done.key', { done: 0, skipped: {}, failed: ['a'], reason: 'No.' })).toBe('admin.bulk.failed:{"count":1,"reason":"No."}:1');
    });
});
