import { useI18n } from 'vue-i18n';
import { useToast } from '../../application/useToast.ts';
import { runBulk } from '../../application/runBulk.ts';
import { planBulk } from '../../domain/bulk.ts';
import { bulkMessage } from '../../i18n/bulkMessage.ts';
import { bulkProgress } from './useSelection.ts';
import type { Ref } from 'vue';

export type BulkAction<T> = { done: string; skip?: (item: T) => string | null; perform: (item: T) => unknown };

export function useBulk<T extends { id: string }>(selection: { items: Ref<T[]>; ids: Ref<string[]> }) {
    const { t } = useI18n();
    const toast = useToast();

    const targets = (action: BulkAction<T>) => planBulk(selection.items.value, action.skip).targets.length;

    async function run(action: BulkAction<T>) {
        if (bulkProgress.value) return;
        const items = selection.items.value;
        bulkProgress.value = { done: 0, total: targets(action) };
        try {
            const outcome = await runBulk(items, action, (done: number, total: number) => { bulkProgress.value = { done, total }; });
            selection.ids.value = selection.ids.value.filter((id) => outcome.failed.includes(id));
            (outcome.failed.length ? toast.error : toast.success)(bulkMessage((key, named, plural) => t(key, named ?? {}, plural ?? 1), action.done, outcome));
        } finally {
            bulkProgress.value = null;
        }
    }

    return { progress: bulkProgress, targets, run };
}
