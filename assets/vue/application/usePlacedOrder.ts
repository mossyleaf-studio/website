import { erase, read, write } from '../infrastructure/storage.ts';
import { PLACED_KEY, PLACED_URL_KEY } from '../domain/cart.ts';
import type { useCart } from './useCart.ts';
import type { useReservation } from './useReservation.ts';

export function usePlacedOrder(cart: ReturnType<typeof useCart>, reservation: Pick<ReturnType<typeof useReservation>, 'release'>) {
    return {
        placed: (reference: string, statusUrl: string | null) => write(PLACED_KEY, reference) && write(PLACED_URL_KEY, statusUrl ?? ''),
        placedUrl: () => read(PLACED_URL_KEY) || null,
        paid: (reference: string) => {
            if (read(PLACED_KEY) !== reference) return false;
            erase(PLACED_KEY, PLACED_URL_KEY);
            reservation.release();
            return cart.keep({ ...cart.cart.value, lines: [] });
        },
    };
}
