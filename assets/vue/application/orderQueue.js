export function orderQueue(api, url, target) {
    let unsaved = 0;
    let saving = Promise.resolve();
    api.hold(url, () => unsaved > 0);

    return (ids) => {
        unsaved += 1;
        const save = saving.catch(() => {}).then(() => api.put(`${url}/order`, { ids }));
        saving = save.then((saved) => {
            unsaved -= 1;
            if (unsaved > 0) return;
            api.publish(url, saved);
            target.value = saved;
        }, (error) => {
            unsaved -= 1;
            if (unsaved === 0) api.refresh(url).catch(() => {});
            throw error;
        });
        return saving;
    };
}
