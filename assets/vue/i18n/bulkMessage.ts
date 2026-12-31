import type { Translate } from './translate.ts';

export function bulkMessage(t: Translate, doneKey: string, { done, skipped, failed, reason }: { done: number; skipped: Record<string, number>; failed: unknown[]; reason: string | null }) {
    return [
        done > 0 && t(doneKey, { count: done }, done),
        ...Object.entries(skipped).map(([why, count]) => t(`admin.bulk.skipped.${why}`, { count }, count)),
        failed.length > 0 && t('admin.bulk.failed', { count: failed.length, reason }, failed.length),
    ].filter((part) => part !== false).join(' ');
}
