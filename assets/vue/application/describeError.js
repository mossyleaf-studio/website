import { t } from '../i18n/index.js';

export const describeError = (error) => error.message || t('common.error');
