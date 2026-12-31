import { describe, expect, it } from 'vitest';
import { effectScope, ref } from 'vue';
import { anyFormDirty, useFormDirty } from './useFormDirty.ts';

describe('useFormDirty', () => {
    it('is dirty only while the form differs from its settled value', () => {
        const text = ref('a');
        const scope = effectScope();
        const { dirty, settle } = scope.run(() => useFormDirty(() => text.value)) ?? expect.fail('No scope.');
        expect(dirty.value).toBe(false);
        text.value = 'ab';
        expect([dirty.value, anyFormDirty()]).toEqual([true, true]);
        text.value = 'a';
        expect([dirty.value, anyFormDirty()]).toEqual([false, false]);
        text.value = 'b';
        settle();
        expect(dirty.value).toBe(false);
        text.value = 'c';
        scope.stop();
        expect(anyFormDirty()).toBe(false);
    });
});
