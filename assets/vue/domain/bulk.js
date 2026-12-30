export function planBulk(items, skip = () => null) {
    const targets = [];
    const skipped = {};
    for (const item of items) {
        const reason = skip(item);
        if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
        else targets.push(item);
    }
    return { targets, skipped };
}
