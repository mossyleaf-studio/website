import type { OrderStatus, Quote } from '../domain/salesTypes.ts';
import { hasAmounts, hasFlags, hasTexts, isFields, itemsOf, type Guard } from './payloadGuards.ts';

const isShipping = (shipping: unknown): boolean => shipping === null
    || (isFields(shipping) && hasAmounts(shipping, ['price']) && (shipping['freeFrom'] === null || hasAmounts(shipping, ['freeFrom'])) && hasFlags(shipping, ['free']));

export const isQuote: Guard<Quote> = (data): data is Quote => isFields(data)
    && itemsOf(data, 'lines', (line) => hasTexts(line, ['sku', 'title', 'url']) && hasAmounts(line, ['unitPrice', 'quantity', 'lineTotal', 'available']))
    && itemsOf(data, 'issues', (issue) => hasTexts(issue, ['type', 'sku']))
    && hasAmounts(data, ['goods', 'total', 'units'])
    && hasFlags(data, ['deliverable'])
    && isShipping(data['shipping']);

export const isOrderStatus: Guard<OrderStatus> = (data): data is OrderStatus => isFields(data)
    && hasTexts(data, ['reference', 'status', 'placedAt'])
    && hasAmounts(data, ['goods', 'shipping', 'total'])
    && itemsOf(data, 'lines', (line) => hasTexts(line, ['title']) && hasAmounts(line, ['quantity', 'unitPrice', 'lineTotal']));
