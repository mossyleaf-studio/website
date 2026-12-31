import { computed, ref } from 'vue';
import { loadPublication, loadReadiness, publishSite, refreshReadiness } from '../infrastructure/api/publication.ts';
import { aboutHref, noteHref, shopHref } from '../domain/publication.ts';
import { currentLanguage } from '../i18n/locale.ts';
import type { Publication, Readiness } from '../domain/contentTypes.ts';

const publication = ref<Publication | null>(null);
const readiness = ref<Readiness | null>(null);

export function usePublication() {
    return {
        publication,
        load: () => loadPublication(publication),
        publish: async (page: string) => {
            publication.value = await publishSite(page);
        },
    };
}

export function usePreview() {
    const { publication, load } = usePublication();
    void load();
    return {
        shop: computed(() => shopHref(publication.value, currentLanguage())),
        about: computed(() => aboutHref(publication.value, currentLanguage())),
        note: computed(() => noteHref(publication.value)),
    };
}

export function useReadiness() {
    return {
        readiness,
        load: () => loadReadiness(readiness),
        refresh: refreshReadiness,
    };
}
