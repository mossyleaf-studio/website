export function bulkMessage(t, doneKey, { done, skipped, failed, reason }) {
    return [
        done > 0 && t(doneKey, { count: done }, done),
        ...Object.entries(skipped).map(([why, count]) => t(`admin.bulk.skipped.${why}`, { count }, count)),
        failed.length > 0 && t('admin.bulk.failed', { count: failed.length, reason }, failed.length),
    ].filter(Boolean).join(' ');
}
