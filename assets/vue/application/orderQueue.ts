import type { Ref } from 'vue';

interface Requests<T> {
    hold: (pending: () => boolean) => void;
    save: (ids: string[]) => Promise<T[]>;
    publish: (saved: T[]) => void;
    refresh: () => Promise<unknown>;
}

export function orderQueue<T>({ hold, save, publish, refresh }: Requests<T>, target: Ref<T[]>) {
    let unsaved = 0;
    let saving: Promise<unknown> = Promise.resolve();
    hold(() => unsaved > 0);

    return (ids: string[]) => {
        unsaved += 1;
        const sent = saving.catch(() => {}).then(() => save(ids));
        saving = sent.then((saved) => {
            unsaved -= 1;
            if (unsaved > 0) return;
            publish(saved);
            target.value = saved;
        }, (error: unknown) => {
            unsaved -= 1;
            if (unsaved === 0) refresh().catch(() => {});
            throw error;
        });
        return saving;
    };
}
