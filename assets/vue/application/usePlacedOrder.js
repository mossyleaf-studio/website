import { erase, read, write } from '../infrastructure/storage.js';
import { PLACED_KEY, PLACED_URL_KEY } from '../domain/cart.js';

export function usePlacedOrder(cart, reservation) {
    return {
        placed: (reference, statusUrl) => write(PLACED_KEY, reference) && write(PLACED_URL_KEY, statusUrl ?? ''),
        placedUrl: () => read(PLACED_URL_KEY) || null,
        paid: (reference) => {
            if (read(PLACED_KEY) !== reference) return false;
            erase(PLACED_KEY, PLACED_URL_KEY);
            reservation.release();
            return cart.keep({ ...cart.cart.value, lines: [] });
        },
    };
}
