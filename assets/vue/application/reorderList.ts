import type { Ref } from 'vue';

export async function reorderList<T extends { id: string }>(list: Ref<T[]>, ids: string[], save: (ids: string[]) => Promise<T[]>) {
    const before = list.value;
    list.value = ids.flatMap((id) => before.filter((item) => item.id === id));
    try {
        list.value = await save(ids);
    } catch (error) {
        list.value = before;
        throw error;
    }
}
