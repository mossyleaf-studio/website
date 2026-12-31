import type { Cents } from './cents.ts';
import type { Artwork, Convention, Image, Link, Typeface } from './contentTypes.ts';
import type { OrderStatus, Picture } from './salesTypes.ts';

export interface Tree { type: string; text?: string; href?: string; level?: number; ordered?: boolean; start?: number; header?: boolean; align?: string; children?: Tree[] }

export interface Country { code: string; name: string }

export interface Chip { key: string; label: string; url: string; hidden?: boolean }

export interface NavigationChild extends Chip { current: boolean }

export interface NavigationEntry { key: string; url: string; current: boolean; children?: NavigationChild[] }

export interface Language { locale: string; url: string; current: boolean }

export type FooterLink = Pick<Link, 'id' | 'title' | 'url'>;

export type ContactLink = Pick<Link, 'id' | 'title' | 'description' | 'url' | 'tape'>;

export interface LegalRef { kind: string; url: string }

export interface DraftLinks { shop: string; note: string; admin: string }

export interface DraftLabels { region: string; title: string; text: string; shop: string; note: string; admin: string }

export interface Layout {
    locale: string;
    preview?: boolean;
    draft?: DraftLinks;
    studioName: string;
    intro: string;
    logo: Image | null;
    announcement: string;
    navigation: NavigationEntry[];
    languages: Language[];
    cartUrl: string;
    reservationUrl: string;
    footer: { links: FooterLink[]; legal: LegalRef[] };
    fonts: { heading: Typeface | null; body: Typeface | null };
}

export type Art = Pick<Artwork, 'id' | 'url' | 'alt' | 'width' | 'height'>;

export type ShownConvention = Pick<Convention, 'id' | 'name' | 'place' | 'startsOn' | 'endsOn' | 'url'> & { note: Tree[] };

export interface Card { title: string; url: string; price: Cents; priceVaries?: boolean; image: Picture | null; soldOut: boolean; hidden?: boolean }

export interface CollectionTile extends Chip { image: Picture | null; count: number }

export interface FilterOption { key: string | null; label: string; url: string; current: boolean; hidden?: boolean }

export interface Filters { categories: FilterOption[]; collections: FilterOption[] }

export interface ShopVariant { sku: string; name: string | null; price: Cents; available: number; soldOut: boolean; state: string; format: string | null; option: string | null }

export interface HomeData {
    page: 'home';
    intro: string;
    featured: Art | null;
    shopUrl: string | null;
    picks?: Card[];
    latest?: Card[];
    about: { title: string; text: Tree[]; url: string };
    collections?: CollectionTile[];
    categories?: Chip[];
    nextConvention?: ShownConvention;
}

export interface CatalogueData {
    page: 'shop' | 'category' | 'collection';
    title: string;
    shopUrl: string;
    category?: { key: string; label: string };
    collection?: { key: string; label: string; hidden?: boolean };
    filters?: Filters;
    products: Card[];
}

export interface ProductFormat { label: string; url: string; price: Cents; priceVaries?: boolean; soldOut: boolean; current: boolean }

export interface ProductData {
    page: 'product';
    title: string;
    description: Tree[];
    facts?: { label: string; value: string }[];
    price: Cents;
    priceVaries?: boolean;
    priceNote: string;
    category: Chip;
    collection?: Chip;
    photos: Picture[];
    variants: ShopVariant[];
    soldOut: boolean;
    hidden?: boolean;
    formats?: ProductFormat[];
    related: Card[];
}

export interface CartData {
    page: 'cart';
    title: string;
    quoteUrl: string;
    countries: Country[];
    defaultCountry: string;
    shopUrl: string;
    checkoutUrl: string | null;
    sandboxMissing?: boolean;
}

export interface CheckoutData {
    page: 'checkout';
    title: string;
    quoteUrl: string;
    ordersUrl: string;
    addressesUrl: string;
    countries: Country[];
    defaultCountry: string;
    termsUrl: string | null;
    cartUrl: string;
    testCard?: boolean;
}

export interface OrderData { page: 'order'; title: string; order: OrderStatus; statusUrl: string }

export interface AboutData { page: 'about'; title: string; text: Tree[]; featured: Art | null; gallery: { title: string; artworks: Art[] } }

export interface ConventionsData { page: 'conventions'; title: string; conventions: ShownConvention[] }

export interface LegalData { page: 'legal'; kind: string; title: string; text: Tree[]; updatedAt: string | null }

export interface ContactData { page: 'contact'; title: string; endpoint: string | null; links: ContactLink[] }

export interface NotFoundData { page: 'not-found' }

export type PageData = HomeData | CatalogueData | ProductData | CartData | CheckoutData | OrderData | AboutData | ConventionsData | LegalData | ContactData | NotFoundData;

export interface ShopContent { layout: Layout; data: PageData }

export interface NoteData {
    studioName: string;
    intro: string;
    logo: Image | null;
    homeNote: { title: string; blocks: Tree[] };
    featured: Art | null;
}
