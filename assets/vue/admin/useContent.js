import { computed, ref } from 'vue';
import { useApi } from '../infrastructure/useApi.js';
import { currentLanguage } from '../i18n/locale.js';
import { orderQueue } from '../application/orderQueue.js';
import { aboutHref, noteHref, shopHref } from '../domain/publication.js';

const TEXTS = '/api/admin/texts';
const LINKS = '/api/admin/links';
const ARTWORKS = '/api/admin/artworks';
const LOGO = '/api/admin/logo';
const PUBLICATION = '/api/admin/publication';
const FONTS = '/api/admin/fonts';
const READINESS = '/api/admin/shop/readiness';

const api = useApi();

const texts = ref(null);
const fontFamilies = ref([]);
const links = ref([]);
const artworks = ref([]);
const saveLinkOrder = orderQueue(api, LINKS, links);
const saveArtworkOrder = orderQueue(api, ARTWORKS, artworks);

function replaceArtwork(saved) {
    artworks.value = artworks.value.map((artwork) => (artwork.id === saved.id ? saved : artwork));
    return saved;
}

export function useTexts() {
    return {
        texts,
        load: () => api.load(TEXTS, texts),
        save: async (section, body) => {
            texts.value = await api.put(`${TEXTS}/${section}`, body);
            return texts.value;
        },
        uploadLogo: async (file) => {
            const body = new FormData();
            body.append('image', file);
            texts.value = await api.post(LOGO, body);
        },
        removeLogo: async () => {
            texts.value = await api.del(LOGO);
        },
        chooseFont: async (role, family) => {
            texts.value = await api.put(`${TEXTS}/fonts/${role}`, { family });
        },
        fontFamilies,
        loadFontFamilies: async () => {
            if (fontFamilies.value.length === 0) fontFamilies.value = (await api.get(FONTS)).families;
        },
    };
}

export function useLinks() {
    return {
        links,
        load: () => api.load(LINKS, links),
        create: (body) => api.post(LINKS, body),
        edit: (id, body) => api.put(`${LINKS}/${id}`, body),
        remove: (id) => api.del(`${LINKS}/${id}`),
        reorder: saveLinkOrder,
    };
}

export function useArtworks() {
    return {
        artworks,
        load: () => api.load(ARTWORKS, artworks),
        upload: (file) => {
            const body = new FormData();
            body.append('image', file);
            return api.post(ARTWORKS, body);
        },
        describe: async (id, body) => replaceArtwork(await api.put(`${ARTWORKS}/${id}`, body)),
        feature: async (id) => {
            artworks.value = await api.put(`${ARTWORKS}/${id}/featured`);
        },
        unfeature: async (id) => replaceArtwork(await api.del(`${ARTWORKS}/${id}/featured`)),
        remove: (id) => api.del(`${ARTWORKS}/${id}`),
        reorder: saveArtworkOrder,
    };
}

const publication = ref(null);

export function usePublication() {
    return {
        publication,
        load: () => api.load(PUBLICATION, publication),
        publish: async (page) => {
            publication.value = await api.post(PUBLICATION, { page });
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

const readiness = ref(null);

export function useReadiness() {
    return {
        readiness,
        load: () => api.load(READINESS, readiness),
        refresh: () => api.refresh(READINESS),
    };
}
