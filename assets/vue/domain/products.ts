import type { Category, Product, Variant } from './catalogueTypes.ts';

type Searched = Pick<Product, 'reference' | 'name' | 'displayName' | 'title' | 'titleFr'> & {
    category: { id: string };
    collection?: { id: string } | null;
    variants: { sku: string }[];
};

const blank = (text: string) => text.trim() === '';

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function completeness(product: Pick<Product, 'titleFr' | 'description' | 'descriptionFr' | 'facts' | 'factsFr'> & { photos: unknown[] }) {
    const gaps: string[] = [];
    if (product.photos.length === 0) gaps.push('noPhoto');
    if (blank(product.titleFr) || (!blank(product.description) && blank(product.descriptionFr)) || (!blank(product.facts) && blank(product.factsFr))) gaps.push('frenchMissing');
    return gaps;
}

export function totalStock(product: { variants: Pick<Variant, 'stock'>[] }) {
    return product.variants.reduce((sum, variant) => sum + variant.stock, 0);
}

export function collectionLabel(collection: Pick<Category, 'name' | 'label' | 'labelFr'>, language: string) {
    const [own, other] = language === 'fr' ? [collection.labelFr, collection.label] : [collection.label, collection.labelFr];
    return own || other || collection.name;
}

export function filterProducts<T extends Searched>(products: T[], { query, category, collection = '' }: { query: string; category: string | null; collection?: string }) {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return products.filter((product) => {
        if (category && product.category.id !== category) return false;
        if (collection === 'none' && product.collection) return false;
        if (collection && collection !== 'none' && product.collection?.id !== collection) return false;
        const haystack = plain([product.reference, product.name, product.displayName, product.title, product.titleFr, ...product.variants.map((variant) => variant.sku)].join(' '));
        return words.every((word) => haystack.includes(word));
    });
}

export function pickSkip(product: Pick<Product, 'retired' | 'picked'>) {
    if (product.retired) return 'retired';
    return product.picked ? 'alreadyPicked' : null;
}

export function pickState(product: Pick<Product, 'picked' | 'visible'>) {
    if (!product.picked) return 'off';
    return product.visible ? 'on' : 'hidden';
}

export function unpickSkip(product: Pick<Product, 'picked'>) {
    return product.picked ? null : 'notPicked';
}

export const pageOf = (index: number, pageSize: number) => Math.floor(index / pageSize) + 1;

export const canShift = (index: number, offset: number, length: number) => index + offset >= 0 && index + offset < length;

export function shift<T>(list: T[], index: number, offset: number): T[] {
    if (!canShift(index, offset, list.length)) return [...list];
    const next = [...list];
    const item = next.splice(index, 1);
    next.splice(index + offset, 0, ...item);
    return next;
}

export const placePage = <T>(list: T[], page: number, pageSize: number, pageRows: T[]): T[] => {
    const start = (page - 1) * pageSize;
    return [...list.slice(0, start), ...pageRows, ...list.slice(start + pageRows.length)];
};

export const pageFromQuery = (value: unknown) => Math.max(1, Number.parseInt(String(Array.isArray(value) ? value[0] : value), 10) || 1);
