import { ref } from 'vue';
import { labelCategory, loadCategories, orderCategories } from '../infrastructure/api/categories.ts';
import { reorderList } from './reorderList.ts';
import type { Category } from '../domain/catalogueTypes.ts';

const categories = ref<Category[]>([]);

export function useCategories() {
    return {
        categories,
        load: () => loadCategories(categories),
        label: async (id: string, body: unknown) => {
            const saved = await labelCategory(id, body);
            categories.value = categories.value.map((category) => (category.id === saved.id ? saved : category));
            return saved;
        },
        reorder: (ids: string[]) => reorderList(categories, ids, orderCategories),
    };
}
