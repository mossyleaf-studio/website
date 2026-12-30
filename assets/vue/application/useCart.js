import { computed, onScopeDispose, readonly, shallowRef } from 'vue';
import { read, write } from '../infrastructure/storage.js';
import { CART_KEY, cartUnits, readCart, removeLine, setCountry, setQuantity } from '../domain/cart.js';

export function useCart() {
    const cart = shallowRef(readCart(read(CART_KEY)));
    const edits = shallowRef(0);

    const keep = (next) => {
        if (JSON.stringify(next) === JSON.stringify(cart.value)) return false;
        cart.value = next;
        write(CART_KEY, JSON.stringify(next));
        return true;
    };

    const change = (next) => {
        const changed = keep(next);
        if (changed) edits.value += 1;
        return changed;
    };

    const reload = () => {
        cart.value = readCart(read(CART_KEY));
    };

    const synchronise = (event) => {
        if (event.key === CART_KEY || event.key === null) reload();
    };
    window.addEventListener('storage', synchronise);
    onScopeDispose(() => window.removeEventListener('storage', synchronise));

    return {
        cart: readonly(cart),
        units: computed(() => cartUnits(cart.value)),
        edits: readonly(edits),
        keep,
        change,
        reload,
        setQuantity: (sku, quantity) => change(setQuantity(cart.value, sku, quantity)),
        remove: (sku) => change(removeLine(cart.value, sku)),
        setCountry: (country) => keep(setCountry(cart.value, country)),
    };
}
