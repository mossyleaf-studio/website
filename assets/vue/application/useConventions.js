import { ref } from 'vue';
import { createConvention, deleteConvention, hideConvention, loadConventions, showConvention, updateConvention } from '../infrastructure/api/conventions.js';

const conventions = ref([]);

function replace(saved) {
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
        show: async (id) => replace(await showConvention(id)),
        hide: async (id) => replace(await hideConvention(id)),
    };
}
