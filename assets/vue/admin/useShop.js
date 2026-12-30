import { ref } from 'vue';
import { useApi } from '../infrastructure/useApi.js';

const CONVENTIONS = '/api/admin/conventions';
const LEGAL_PAGES = '/api/admin/legal-pages';
const SHIPPING_ZONES = '/api/admin/shipping-zones';

const api = useApi();

const conventions = ref([]);

export function useConventions() {
    const replace = (saved) => {
        conventions.value = conventions.value.map((convention) => (convention.id === saved.id ? saved : convention));
        return saved;
    };
    return {
        conventions,
        load: () => api.load(CONVENTIONS, conventions),
        create: (body) => api.post(CONVENTIONS, body),
        edit: (id, body) => api.put(`${CONVENTIONS}/${id}`, body),
        remove: (id) => api.del(`${CONVENTIONS}/${id}`),
        show: async (id) => replace(await api.put(`${CONVENTIONS}/${id}/visibility`)),
        hide: async (id) => replace(await api.del(`${CONVENTIONS}/${id}/visibility`)),
    };
}

const legalPages = ref([]);

export function useLegalPages() {
    return {
        legalPages,
        load: () => api.load(LEGAL_PAGES, legalPages),
        save: async (kind, body) => {
            const saved = await api.put(`${LEGAL_PAGES}/${kind}`, body);
            legalPages.value = legalPages.value.map((page) => (page.kind === kind ? saved : page));
            return saved;
        },
    };
}

const shippingZones = ref([]);

export function useShippingZones() {
    return {
        shippingZones,
        load: () => api.load(SHIPPING_ZONES, shippingZones),
        save: async (code, body) => {
            const saved = await api.put(`${SHIPPING_ZONES}/${code}`, body);
            shippingZones.value = shippingZones.value.map((zone) => (zone.code === code ? saved : zone));
            return saved;
        },
    };
}
