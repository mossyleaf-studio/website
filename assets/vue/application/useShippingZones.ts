import { ref } from 'vue';
import { loadShippingZones, saveShippingZone } from '../infrastructure/api/shippingZones.ts';
import type { ShippingZone } from '../domain/salesTypes.ts';

const shippingZones = ref<ShippingZone[]>([]);

export function useShippingZones() {
    return {
        shippingZones,
        load: () => loadShippingZones(shippingZones),
        save: async (code: string, body: unknown) => {
            const saved = await saveShippingZone(code, body);
            shippingZones.value = shippingZones.value.map((zone) => (zone.code === code ? saved : zone));
            return saved;
        },
    };
}
