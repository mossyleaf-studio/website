export function planBulk<T>(items: T[], skip: (item: T) => string | null = () => null) {
    const targets: T[] = [];
    const skipped: Record<string, number> = {};
    for (const item of items) {
        const reason = skip(item);
        if (reason) skipped[reason] = (skipped[reason] ?? 0) + 1;
        else targets.push(item);
    }
    return { targets, skipped };
}
