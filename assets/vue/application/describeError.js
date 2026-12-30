import { NetworkError } from '../domain/networkError.js';
import { t } from '../i18n/index.js';

export function describeError(error) {
    if (error instanceof NetworkError) return t('common.unreachable');
    return error.message || t('common.error');
}
