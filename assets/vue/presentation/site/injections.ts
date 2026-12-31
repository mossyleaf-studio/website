import { inject, type InjectionKey } from 'vue';
import type { useCart } from '../../application/useCart.ts';
import type { usePlacedOrder } from '../../application/usePlacedOrder.ts';
import type { useReservation } from '../../application/useReservation.ts';
import type { NavigationEntry } from '../../domain/pageTypes.ts';

export const CART: InjectionKey<ReturnType<typeof useCart>> = Symbol('cart');
export const RESERVATION: InjectionKey<ReturnType<typeof useReservation>> = Symbol('reservation');
export const PLACED_ORDER: InjectionKey<ReturnType<typeof usePlacedOrder>> = Symbol('placedOrder');
export const NAVIGATION: InjectionKey<NavigationEntry[]> = Symbol('navigation');

export function provided<T>(key: InjectionKey<T>): T {
    const value = inject(key);
    if (value === undefined) throw new Error(`Nothing provides ${String(key.description)}`);

    return value;
}
