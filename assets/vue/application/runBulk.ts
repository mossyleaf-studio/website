import { planBulk } from '../domain/bulk.ts';
import { describeError } from './describeError.ts';

export async function runBulk<T extends { id: string }>(items: T[], { skip, perform }: { skip?: (item: T) => string | null; perform: (item: T) => unknown }, progress: (done: number, total: number) => void = () => {}) {
    const { targets, skipped } = planBulk(items, skip);
    const failed: string[] = [];
    let done = 0;
    let reason: string | null = null;
    for (const item of targets) {
        try {
            await perform(item);
            done += 1;
        } catch (error) {
            failed.push(item.id);
            reason ??= describeError(error);
        }
        progress(done + failed.length, targets.length);
    }
    return { done, skipped, failed, reason };
}
