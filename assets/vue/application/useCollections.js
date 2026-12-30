import { ref } from 'vue';
import { hideCollection, labelCollection, loadCollections, orderCollections, showCollection } from '../infrastructure/api/collections.js';
import { reorderList } from './reorderList.js';

const collections = ref([]);

function replaceCollection(saved) {
    collections.value = collections.value.map((collection) => (collection.id === saved.id ? saved : collection));
    return saved;
}

export function useCollections() {
    return {
        collections,
        load: () => loadCollections(collections),
        label: async (id, body) => replaceCollection(await labelCollection(id, body)),
        show: async (id) => replaceCollection(await showCollection(id)),
        hide: async (id) => replaceCollection(await hideCollection(id)),
        reorder: (ids) => reorderList(collections, ids, orderCollections),
    };
}
