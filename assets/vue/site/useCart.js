import { computed, onScopeDispose, readonly, shallowRef } from 'vue';
import { postJson } from './api.js';
import { CART_KEY, PLACED_KEY, PLACED_URL_KEY, RESERVATION_KEY, addLine, cartUnits, differsFrom, emptyCart, keepReserved, newCartId, quantityOf, readCart, readReservation, removeLine, reservationDue, setCountry, setQuantity, settle } from './cart.js';

const read = (key) => {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
};

const write = (key, value) => {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        return false;
    }
    return true;
};

const erase = (...keys) => {
    try {
        keys.forEach((key) => window.localStorage.removeItem(key));
    } catch {
        return false;
    }
    return true;
};

const failureOf = (error) => (error?.status === 429 ? 'tooMany' : 'other');

export function useCart() {
    const cart = shallowRef(readCart(read(CART_KEY)));
    const reservation = shallowRef(readReservation(read(RESERVATION_KEY)));
    const alert = shallowRef([]);
    let url = null;
    let reserved = cart.value.lines;
    let tail = Promise.resolve();
    let waiting = null;
    let carried = false;

    const keep = (next) => {
        if (JSON.stringify(next) === JSON.stringify(cart.value)) return false;
        cart.value = next;
        write(CART_KEY, JSON.stringify(next));
        return true;
    };

    const remember = (next) => {
        reservation.value = next;
        next === null ? erase(RESERVATION_KEY) : write(RESERVATION_KEY, JSON.stringify(next));
    };

    const markDue = () => {
        if (reservation.value && reservation.value.until !== null) remember({ ...reservation.value, until: null });
    };

    const identify = () => {
        if (!reservation.value) remember({ id: newCartId(), until: null });
        return reservation.value.id;
    };

    const adopt = (answer) => {
        if (!reservation.value) return;
        reserved = answer.lines;
        remember({ id: reservation.value.id, until: answer.expiresIn === null ? null : Date.now() + answer.expiresIn * 1000 });
    };

    const enqueue = (task) => {
        const run = tail.then(task);
        tail = run.catch(() => {});
        return run;
    };

    const send = (lines) => postJson(url, { cart: identify(), lines });

    const reserve = async (force) => {
        waiting = null;
        const sent = cart.value.lines;
        if (!differsFrom(cart.value, reserved) && !(force && sent.length)) return { issues: [] };
        markDue();
        let answer;
        try {
            answer = await send(sent);
        } catch (error) {
            keep(keepReserved(cart.value, reserved, sent));
            return { failure: failureOf(error) };
        }
        adopt(answer);
        keep(keepReserved(cart.value, answer.lines, sent));
        return { issues: answer.issues };
    };

    const sync = (force = false) => (waiting ??= enqueue(() => reserve(force)));

    const add = (line) =>
        enqueue(async () => {
            const current = cart.value;
            const next = addLine(current, line);
            if (JSON.stringify(next) === JSON.stringify(current)) return { status: 'full' };
            markDue();
            let answer;
            try {
                answer = await send(next.lines);
            } catch (error) {
                return { status: failureOf(error) === 'tooMany' ? 'tooMany' : 'unreachable' };
            }
            adopt(answer);
            keep(settle(current, answer));
            const others = answer.issues.filter((issue) => issue.sku !== line.sku);
            if (others.length) alert.value = others;
            const before = quantityOf(current.lines, line.sku);
            const granted = quantityOf(answer.lines, line.sku);
            if (granted >= quantityOf(next.lines, line.sku)) return { status: 'added', count: granted - before };

            return { status: granted > before ? 'partly' : 'gone', count: Math.max(0, granted - before) };
        });

    const load = (next) => {
        if (next) url = next;
        if (carried) carried = false;
        else alert.value = [];
        if (!reservationDue(cart.value, reservation.value, Date.now())) return tail;

        return sync(true).then((result) => {
            if (result.issues?.length) alert.value = result.issues;
        });
    };

    const change = (next) => {
        const changed = keep(next);
        if (changed) markDue();
        return changed;
    };

    const synchronise = (event) => {
        if (event.key === CART_KEY || event.key === null) cart.value = readCart(read(CART_KEY));
        if (event.key === RESERVATION_KEY || event.key === null) reservation.value = readReservation(read(RESERVATION_KEY));
    };
    window.addEventListener('storage', synchronise);
    onScopeDispose(() => window.removeEventListener('storage', synchronise));

    return {
        cart: readonly(cart),
        units: computed(() => cartUnits(cart.value)),
        refresh: () => {
            synchronise({ key: null });
            reserved = cart.value.lines;
        },
        id: computed(() => reservation.value?.id ?? null),
        alert: readonly(alert),
        add,
        sync,
        load,
        settled: () => tail,
        carry: () => {
            carried = true;
        },
        setQuantity: (sku, quantity) => change(setQuantity(cart.value, sku, quantity)),
        remove: (sku) => change(removeLine(cart.value, sku)),
        setCountry: (country) => keep(setCountry(cart.value, country)),
        settle: (quote) => {
            const changed = change(settle(cart.value, quote));
            if (changed) sync();
            return changed;
        },
        placed: (reference, statusUrl) => write(PLACED_KEY, reference) && write(PLACED_URL_KEY, statusUrl ?? ''),
        placedUrl: () => read(PLACED_URL_KEY) || null,
        paid: (reference) => {
            if (read(PLACED_KEY) !== reference) return false;
            const id = reservation.value?.id;
            erase(PLACED_KEY, PLACED_URL_KEY);
            remember(null);
            reserved = [];
            if (id) enqueue(() => postJson(url, { cart: id, lines: [] })).catch(() => {});
            return keep({ ...cart.value, lines: [] });
        },
    };
}
