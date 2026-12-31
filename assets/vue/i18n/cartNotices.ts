import { issueNames } from '../domain/cart.ts';
import type { QuoteIssue } from '../domain/salesTypes.ts';
import type { Translate } from './translate.ts';

export function issueNotices(issues: readonly QuoteIssue[], t: Translate, locale: string) {
    const listed = (type: string) => {
        const { titles, unnamed } = issueNames(issues, type);
        const names = unnamed ? [...titles, t('cart.issues.unnamed', { count: unnamed }, unnamed)] : titles;
        return names.length ? t(`cart.issues.${type}`, { products: new Intl.ListFormat(locale, { type: 'conjunction' }).format(names) }) : null;
    };

    return ['removed', 'reduced'].map(listed).filter(Boolean) as string[];
}
