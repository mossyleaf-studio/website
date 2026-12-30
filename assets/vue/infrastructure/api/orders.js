import { useApi } from '../useApi.js';

const ORDERS = '/api/admin/orders';

const api = useApi();

export const loadOrders = (target) => api.load(ORDERS, target);
export const shipOrder = (id, trackingNumber) => api.post(`${ORDERS}/${id}/shipment`, { trackingNumber });
export const cancelOrder = (id) => api.post(`${ORDERS}/${id}/cancellation`);
export const checkOrderPayment = (id) => api.post(`${ORDERS}/${id}/payment-check`);
export const deleteOrder = (id) => api.del(`${ORDERS}/${id}`);
