import type { Cents } from './cents.ts';

export interface Category { id: string; name: string; label: string; labelFr: string }

export interface Collection extends Category { shown: boolean; position: number; onSale: number }

export interface Variant { sku: string; name: string | null; stock: number }

export interface Photo { id: string; url: string; width: number; height: number; thumbUrl: string; thumbWidth: number; thumbHeight: number }

export interface Product {
    id: string;
    reference: string;
    name: string;
    displayName: string;
    category: Category;
    collection: Category | null;
    price: Cents;
    variants: Variant[];
    retired: boolean;
    slug: string;
    title: string;
    titleFr: string;
    description: string;
    descriptionFr: string;
    facts: string;
    factsFr: string;
    visible: boolean;
    picked: boolean;
    position: number;
    photos: Photo[];
    onSale: boolean;
    preview: Record<string, string> | null;
}
