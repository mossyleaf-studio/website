import { ref } from 'vue';
import { loadLegalPages, updateLegalPage } from '../infrastructure/api/legalPages.ts';
import type { LegalPage } from '../domain/contentTypes.ts';

const legalPages = ref<LegalPage[]>([]);

export function useLegalPages() {
    return {
        legalPages,
        load: () => loadLegalPages(legalPages),
        save: async (kind: string, body: unknown) => {
            const saved = await updateLegalPage(kind, body);
            legalPages.value = legalPages.value.map((page) => (page.kind === kind ? saved : page));
            return saved;
        },
    };
}
