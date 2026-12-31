export type Cents = number & { readonly __brand: 'Cents' };

export const toCents = (value: number): Cents => Math.round(value) as Cents;

export const isCents = (value: unknown): value is Cents => Number.isInteger(value);

export const lineTotalOf = (unitPrice: Cents, quantity: number): Cents => toCents(unitPrice * quantity);

export const centsBetween = (more: Cents, less: Cents): Cents => toCents(more - less);
