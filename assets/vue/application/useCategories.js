import { ref } from 'vue';
import { labelCategory, loadCategories, orderCategories } from '../infrastructure/api/categories.js';
import { reorderList } from './reorderList.js';

const categories = ref([]);

export function useCategories() {
    return {
        categories,
        load: () => loadCategories(categories),
        label: async (id, body) => {
            const saved = await labelCategory(id, body);
            categories.value = categories.value.map((category) => (category.id === saved.id ? saved : category));
            return saved;
        },
        reorder: (ids) => reorderList(categories, ids, orderCategories),
    };
}
