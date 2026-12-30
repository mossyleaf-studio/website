import { ref } from 'vue';
import { cancelOrder, checkOrderPayment, deleteOrder, loadOrders, shipOrder } from '../infrastructure/api/orders.js';

const orders = ref([]);

function replaceOrder(saved) {
    orders.value = orders.value.map((order) => (order.id === saved.id ? saved : order));
    return saved;
}

export function useOrders() {
    return {
        orders,
        load: () => loadOrders(orders),
        ship: async (id, trackingNumber) => replaceOrder(await shipOrder(id, trackingNumber)),
        cancel: async (id) => replaceOrder(await cancelOrder(id)),
        checkPayment: async (id) => replaceOrder(await checkOrderPayment(id)),
        remove: async (id) => {
            await deleteOrder(id);
            orders.value = orders.value.filter((order) => order.id !== id);
        },
    };
}
