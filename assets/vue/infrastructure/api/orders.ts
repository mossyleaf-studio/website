import type { Ref } from 'vue';
import type { Order } from '../../domain/salesTypes.ts';
import { isOrder, isOrders } from '../adminGuards.ts';
import { checked } from '../payloadGuards.ts';
import { guard } from '../responseCache.ts';
import { useApi } from '../useApi.ts';

const ORDERS = '/api/admin/orders';

const api = useApi();
guard(ORDERS, isOrders);

const order = checked(isOrder);

export const loadOrders = (target: Ref<Order[]>) => api.load(ORDERS, target);
export const shipOrder = async (id: string, trackingNumber: string) => order(await api.post(`${ORDERS}/${id}/shipment`, { trackingNumber }));
export const cancelOrder = async (id: string) => order(await api.post(`${ORDERS}/${id}/cancellation`));
export const checkOrderPayment = async (id: string) => order(await api.post(`${ORDERS}/${id}/payment-check`));
export const deleteOrder = (id: string) => api.del(`${ORDERS}/${id}`);
