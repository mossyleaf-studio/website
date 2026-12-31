import type { Cents } from '../domain/cents.ts';
import type { Translate } from './translate.ts';

export const formatPrice = (cents: Cents, locale: string) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100);

export const priceLabel = (t: Translate, cents: Cents, locale: string, varies: boolean) => (varies ? t('product.fromPrice', { price: formatPrice(cents, locale) }) : formatPrice(cents, locale));
