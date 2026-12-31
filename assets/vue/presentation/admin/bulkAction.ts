import type { BulkAction as Run } from '../composables/useBulk.ts';

export type BulkAction<T> = Run<T> & {
    key: string;
    label: (count: number) => string;
    tone?: 'danger';
    confirm?: (count: number) => string;
};
