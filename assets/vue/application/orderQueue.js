export function orderQueue({ hold, save, publish, refresh }, target) {
    let unsaved = 0;
    let saving = Promise.resolve();
    hold(() => unsaved > 0);

    return (ids) => {
        unsaved += 1;
        const sent = saving.catch(() => {}).then(() => save(ids));
        saving = sent.then((saved) => {
            unsaved -= 1;
            if (unsaved > 0) return;
            publish(saved);
            target.value = saved;
        }, (error) => {
            unsaved -= 1;
            if (unsaved === 0) refresh().catch(() => {});
            throw error;
        });
        return saving;
    };
}
