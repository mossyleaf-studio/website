import { computed, onScopeDispose, readonly, shallowRef } from 'vue';
import { read, write } from '../infrastructure/storage.ts';
import { CART_KEY, cartUnits, readCart, removeLine, setCountry, setQuantity } from '../domain/cart.ts';
import type { Cart } from '../domain/salesTypes.ts';

export function useCart() {
    const cart = shallowRef(readCart(read(CART_KEY)));
    const edits = shallowRef(0);
    const reloads = shallowRef(0);

    const keep = (next: Cart) => {
        if (JSON.stringify(next) === JSON.stringify(cart.value)) return false;
        cart.value = next;
        write(CART_KEY, JSON.stringify(next));
        return true;
    };

    const change = (next: Cart) => {
        const changed = keep(next);
        if (changed) edits.value += 1;
        return changed;
    };

    const reload = () => {
        const next = readCart(read(CART_KEY));
        if (JSON.stringify(next) !== JSON.stringify(cart.value)) reloads.value += 1;
        cart.value = next;
    };

    const synchronise = (event: StorageEvent) => {
        if (event.key === CART_KEY || event.key === null) reload();
    };
    window.addEventListener('storage', synchronise);
    onScopeDispose(() => window.removeEventListener('storage', synchronise));

    return {
        cart: readonly(cart),
        units: computed(() => cartUnits(cart.value)),
        edits: readonly(edits),
        reloads: readonly(reloads),
        keep,
        change,
        reload,
        setQuantity: (sku: string, quantity: number) => change(setQuantity(cart.value, sku, quantity)),
        remove: (sku: string) => change(removeLine(cart.value, sku)),
        setCountry: (country: string | null) => keep(setCountry(cart.value, country)),
    };
}
