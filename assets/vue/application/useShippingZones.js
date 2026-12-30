import { ref } from 'vue';
import { loadShippingZones, saveShippingZone } from '../infrastructure/api/shippingZones.js';

const shippingZones = ref([]);

export function useShippingZones() {
    return {
        shippingZones,
        load: () => loadShippingZones(shippingZones),
        save: async (code, body) => {
            const saved = await saveShippingZone(code, body);
            shippingZones.value = shippingZones.value.map((zone) => (zone.code === code ? saved : zone));
            return saved;
        },
    };
}
