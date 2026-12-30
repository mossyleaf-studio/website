import { ref } from 'vue';
import { loadLegalPages, updateLegalPage } from '../infrastructure/api/legalPages.js';

const legalPages = ref([]);

export function useLegalPages() {
    return {
        legalPages,
        load: () => loadLegalPages(legalPages),
        save: async (kind, body) => {
            const saved = await updateLegalPage(kind, body);
            legalPages.value = legalPages.value.map((page) => (page.kind === kind ? saved : page));
            return saved;
        },
    };
}
