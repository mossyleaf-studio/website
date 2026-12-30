import { useApi } from '../useApi.js';

const SHIPPING_ZONES = '/api/admin/shipping-zones';

const api = useApi();

export const loadShippingZones = (target) => api.load(SHIPPING_ZONES, target);
export const saveShippingZone = (code, body) => api.put(`${SHIPPING_ZONES}/${code}`, body);
