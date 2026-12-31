import { ref } from 'vue';
import { hideCollection, labelCollection, loadCollections, orderCollections, showCollection } from '../infrastructure/api/collections.ts';
import { reorderList } from './reorderList.ts';
import type { Collection } from '../domain/catalogueTypes.ts';

const collections = ref<Collection[]>([]);

function replaceCollection(saved: Collection) {
    collections.value = collections.value.map((collection) => (collection.id === saved.id ? saved : collection));
    return saved;
}

export function useCollections() {
    return {
        collections,
        load: () => loadCollections(collections),
        label: async (id: string, body: unknown) => replaceCollection(await labelCollection(id, body)),
        show: async (id: string) => replaceCollection(await showCollection(id)),
        hide: async (id: string) => replaceCollection(await hideCollection(id)),
        reorder: (ids: string[]) => reorderList(collections, ids, orderCollections),
    };
}
