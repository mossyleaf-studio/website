import { ApiError } from '../domain/apiError.ts';
import { isCents } from '../domain/cents.ts';

export type Guard<T> = (data: unknown) => data is T;
type Fields = Record<string, unknown>;

export const isFields = (data: unknown): data is Fields => typeof data === 'object' && data !== null && !Array.isArray(data);

export const hasAmounts = (data: Fields, keys: string[]): boolean => keys.every((key) => isCents(data[key]));

export const hasTexts = (data: Fields, keys: string[]): boolean => keys.every((key) => typeof data[key] === 'string');

export const hasFlags = (data: Fields, keys: string[]): boolean => keys.every((key) => typeof data[key] === 'boolean');

export const listOf = <T>(guard: Guard<T>): Guard<T[]> => (data): data is T[] => Array.isArray(data) && data.every(guard);

export const itemsOf = (data: Fields, key: string, check: (item: Fields) => boolean): boolean => {
    const items = data[key];

    return Array.isArray(items) && items.every((item) => isFields(item) && check(item));
};

export const checked = <T>(guard: Guard<T>) => (data: unknown): T => {
    if (!guard(data)) throw new ApiError('', 200);

    return data;
};
