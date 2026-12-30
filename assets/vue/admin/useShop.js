import { ref } from 'vue';
import { useApi } from '../infrastructure/useApi.js';

const SHIPPING_ZONES = '/api/admin/shipping-zones';

const api = useApi();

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
