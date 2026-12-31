import { ref } from 'vue';
import { createConvention, deleteConvention, hideConvention, loadConventions, showConvention, updateConvention } from '../infrastructure/api/conventions.ts';
import type { Convention } from '../domain/contentTypes.ts';

const conventions = ref<Convention[]>([]);

function replace(saved: Convention) {
    conventions.value = conventions.value.map((convention) => (convention.id === saved.id ? saved : convention));
    return saved;
}

export function useConventions() {
    return {
        conventions,
        load: () => loadConventions(conventions),
        create: createConvention,
        edit: updateConvention,
        remove: deleteConvention,
        show: async (id: string) => replace(await showConvention(id)),
        hide: async (id: string) => replace(await hideConvention(id)),
    };
}
