import { NetworkError } from '../domain/networkError.ts';
import { t } from '../i18n/index.ts';

export function describeError(error: unknown) {
    if (error instanceof NetworkError) return t('common.unreachable');
    return (error instanceof Error ? error.message : '') || t('common.error');
}
