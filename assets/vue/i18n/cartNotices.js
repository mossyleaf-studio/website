import { issueNames } from '../domain/cart.js';

export function issueNotices(issues, t, locale) {
    const listed = (type) => {
        const { titles, unnamed } = issueNames(issues, type);
        const names = unnamed ? [...titles, t('cart.issues.unnamed', { count: unnamed }, unnamed)] : titles;
        return names.length ? t(`cart.issues.${type}`, { products: new Intl.ListFormat(locale, { type: 'conjunction' }).format(names) }) : null;
    };

    return ['removed', 'reduced'].map(listed).filter(Boolean);
}
