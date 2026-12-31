import { ref } from 'vue';
import { isOrder } from '../infrastructure/adminGuards.ts';
import { cancelOrder, checkOrderPayment, deleteOrder, loadOrders, shipOrder } from '../infrastructure/api/orders.ts';
import type { Order } from '../domain/salesTypes.ts';

const orders = ref<Order[]>([]);

function replaceOrder(saved: Order) {
    orders.value = orders.value.map((order) => (order.id === saved.id ? saved : order));
    return saved;
}

export function useOrders() {
    return {
        orders,
        isWhole: isOrder,
        load: () => loadOrders(orders),
        ship: async (id: string, trackingNumber: string) => replaceOrder(await shipOrder(id, trackingNumber)),
        cancel: async (id: string) => replaceOrder(await cancelOrder(id)),
        checkPayment: async (id: string) => replaceOrder(await checkOrderPayment(id)),
        remove: async (id: string) => {
            await deleteOrder(id);
            orders.value = orders.value.filter((order) => order.id !== id);
        },
    };
}
