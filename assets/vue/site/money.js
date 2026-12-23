export const formatPrice = (cents, locale) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100);

export const priceLabel = (t, cents, locale, varies) => (varies ? t('product.fromPrice', { price: formatPrice(cents, locale) }) : formatPrice(cents, locale));
