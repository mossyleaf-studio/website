import { planBulk } from '../domain/bulk.js';
import { describeError } from './describeError.js';

export async function runBulk(items, { skip, perform }, progress = () => {}) {
    const { targets, skipped } = planBulk(items, skip);
    const failed = [];
    let done = 0;
    let reason = null;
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
