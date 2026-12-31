import type { Product } from '../domain/catalogueTypes.ts';
import type { Order, ShippingZone } from '../domain/salesTypes.ts';
import { hasAmounts, hasFlags, hasTexts, isFields, itemsOf, listOf, type Guard } from './payloadGuards.ts';

const isOrderRow: Guard<Order> = (data): data is Order => isFields(data)
    && hasTexts(data, ['id', 'reference', 'status', 'placedAt', 'name', 'email', 'country'])
    && hasFlags(data, ['test'])
    && hasAmounts(data, ['total', 'units']);

export const isOrder: Guard<Order> = (data): data is Order => isOrderRow(data) && isFields(data)
    && hasTexts(data, ['line1', 'postalCode', 'city', 'statusUrl'])
    && hasFlags(data, ['hasCheckout'])
    && hasAmounts(data, ['goods', 'shipping'])
    && itemsOf(data, 'lines', (line) => hasTexts(line, ['sku', 'title']) && hasAmounts(line, ['quantity', 'unitPrice', 'lineTotal']));

export const isProduct: Guard<Product> = (data): data is Product => isFields(data)
    && hasTexts(data, ['id', 'reference', 'name', 'displayName', 'slug', 'title', 'titleFr', 'description', 'descriptionFr', 'facts', 'factsFr'])
    && hasFlags(data, ['retired', 'visible', 'picked'])
    && hasAmounts(data, ['price'])
    && isFields(data['category'])
    && itemsOf(data, 'variants', (variant) => hasTexts(variant, ['sku']) && hasAmounts(variant, ['stock']))
    && itemsOf(data, 'photos', (photo) => hasTexts(photo, ['id']));

export const isShippingZone: Guard<ShippingZone> = (data): data is ShippingZone => isFields(data)
    && hasTexts(data, ['code'])
    && hasFlags(data, ['enabled'])
    && hasAmounts(data, ['price'])
    && (data['freeFrom'] === null || hasAmounts(data, ['freeFrom']));

export const isOrders = listOf(isOrderRow);
export const isProducts = listOf(isProduct);
export const isShippingZones = listOf(isShippingZone);
