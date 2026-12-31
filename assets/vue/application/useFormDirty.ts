import { computed, onScopeDispose, ref, watch } from 'vue';

const dirtyForms = new Set<symbol>();

export const anyFormDirty = () => dirtyForms.size > 0;

export function useFormDirty(source: () => unknown) {
    const serialize = () => JSON.stringify(source());
    const baseline = ref(serialize());
    const dirty = computed(() => serialize() !== baseline.value);
    const id = Symbol('form');

    watch(dirty, (value) => {
        if (value) dirtyForms.add(id);
        else dirtyForms.delete(id);
    }, { immediate: true, flush: 'sync' });
    onScopeDispose(() => dirtyForms.delete(id));

    return { dirty, settle: () => { baseline.value = serialize(); } };
}
