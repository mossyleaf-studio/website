import { computed, onScopeDispose, readonly, shallowRef, toRaw, watch } from 'vue';
import { requestReservation } from '../infrastructure/api/checkout.ts';
import { erase, read, write } from '../infrastructure/storage.ts';
import { RESERVATION_KEY, addLine, differsFrom, keepReserved, newCartId, quantityOf, type HeldCart, readReservation, reservationDue, settle } from '../domain/cart.ts';
import { failureOf } from './failureOf.ts';
import type { CartLine, QuoteIssue, Reservation } from '../domain/salesTypes.ts';
import type { useCart } from './useCart.ts';

type Outcome = { issues?: QuoteIssue[]; failure?: 'tooMany' | 'other' };

export function useReservation(cart: ReturnType<typeof useCart>) {
    const current = () => toRaw(cart.cart.value);
    const reservation = shallowRef(readReservation(read(RESERVATION_KEY)));
    const alert = shallowRef<QuoteIssue[]>([]);
    let url: string | null = null;
    let reserved = current().lines;
    let tail: Promise<unknown> = Promise.resolve();
    let waiting: Promise<Outcome> | null = null;
    let carried = false;

    const remember = (next: HeldCart | null) => {
        reservation.value = next;
        if (next === null) erase(RESERVATION_KEY);
        else write(RESERVATION_KEY, JSON.stringify(next));
    };

    const markDue = () => {
        if (reservation.value && reservation.value.until !== null) remember({ ...reservation.value, until: null });
    };
    watch(cart.edits, markDue, { flush: 'sync' });

    const identify = () => {
        if (!reservation.value) remember({ id: newCartId(), until: null });
        return (reservation.value as HeldCart).id;
    };

    const adopt = (answer: Reservation) => {
        if (!reservation.value) return;
        reserved = answer.lines;
        remember({ id: reservation.value.id, until: answer.expiresIn === null ? null : Date.now() + answer.expiresIn * 1000 });
    };

    const enqueue = <T>(task: () => T | Promise<T>) => {
        const run = tail.then(task);
        tail = run.catch(() => {});
        return run;
    };

    const send = (lines: readonly CartLine[]) => requestReservation(url as string, identify(), lines);

    const reserve = async (force: boolean): Promise<Outcome> => {
        waiting = null;
        const sent = current().lines;
        if (!differsFrom(current(), reserved) && !(force && sent.length)) return { issues: [] };
        markDue();
        let answer: Reservation;
        try {
            answer = await send(sent);
        } catch (error) {
            cart.keep(keepReserved(current(), reserved, sent));
            return { failure: failureOf(error) };
        }
        adopt(answer);
        cart.keep(keepReserved(current(), answer.lines, sent));
        return { issues: answer.issues };
    };

    const sync = (force = false) => (waiting ??= enqueue(() => reserve(force)));

    const add = (line: CartLine) =>
        enqueue(async () => {
            const before = current();
            const next = addLine(before, line);
            if (JSON.stringify(next) === JSON.stringify(before)) return { status: 'full' };
            markDue();
            let answer: Reservation;
            try {
                answer = await send(next.lines);
            } catch (error) {
                return { status: failureOf(error) === 'tooMany' ? 'tooMany' : 'unreachable' };
            }
            adopt(answer);
            cart.keep(settle(before, answer));
            const others = answer.issues.filter((issue) => issue.sku !== line.sku);
            if (others.length) alert.value = others;
            const held = quantityOf(before.lines, line.sku);
            const granted = quantityOf(answer.lines, line.sku);
            if (granted >= quantityOf(next.lines, line.sku)) return { status: 'added', count: granted - held };

            return { status: granted > held ? 'partly' : 'gone', count: Math.max(0, granted - held) };
        });

    const load = (next?: string) => {
        if (next) url = next;
        if (carried) carried = false;
        else alert.value = [];
        if (!reservationDue(current(), reservation.value, Date.now())) return tail;

        return sync(true).then((result) => {
            if (result.issues?.length) alert.value = result.issues;
        });
    };

    const reload = () => {
        reservation.value = readReservation(read(RESERVATION_KEY));
    };

    const synchronise = (event: StorageEvent) => {
        if (event.key === RESERVATION_KEY || event.key === null) reload();
    };
    window.addEventListener('storage', synchronise);
    onScopeDispose(() => window.removeEventListener('storage', synchronise));

    return {
        id: computed(() => reservation.value?.id ?? null),
        alert: readonly(alert),
        add,
        sync,
        load,
        settled: () => tail,
        carry: () => {
            carried = true;
        },
        refresh: () => {
            cart.reload();
            reload();
            reserved = current().lines;
        },
        settle: (quote: { lines: readonly CartLine[] }) => {
            const changed = cart.change(settle(current(), quote));
            if (changed) void sync();
            return changed;
        },
        release: () => {
            const id = reservation.value?.id;
            remember(null);
            reserved = [];
            if (id) enqueue(() => requestReservation(url as string, id, [])).catch(() => {});
        },
    };
}
