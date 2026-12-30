import { computed, ref } from 'vue';
import { loadPublication, loadReadiness, publishSite, refreshReadiness } from '../infrastructure/api/publication.js';
import { aboutHref, noteHref, shopHref } from '../domain/publication.js';
import { currentLanguage } from '../i18n/locale.js';

const publication = ref(null);
const readiness = ref(null);

export function usePublication() {
    return {
        publication,
        load: () => loadPublication(publication),
        publish: async (page) => {
            publication.value = await publishSite(page);
        },
    };
}

export function usePreview() {
    const { publication, load } = usePublication();
    load();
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
