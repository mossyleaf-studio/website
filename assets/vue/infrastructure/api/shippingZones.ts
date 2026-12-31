import type { Ref } from 'vue';
import type { ShippingZone } from '../../domain/salesTypes.ts';
import { isShippingZone, isShippingZones } from '../adminGuards.ts';
import { checked } from '../payloadGuards.ts';
import { guard } from '../responseCache.ts';
import { useApi } from '../useApi.ts';

const SHIPPING_ZONES = '/api/admin/shipping-zones';

const api = useApi();
guard(SHIPPING_ZONES, isShippingZones);

const zone = checked(isShippingZone);

export const loadShippingZones = (target: Ref<ShippingZone[]>) => api.load(SHIPPING_ZONES, target);
export const saveShippingZone = async (code: string, body: unknown) => zone(await api.put(`${SHIPPING_ZONES}/${code}`, body));
