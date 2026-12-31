import type { Cents } from './cents.ts';

export interface CartLine { sku: string; quantity: number }

export interface Cart { lines: readonly CartLine[]; country: string | null }

export interface QuoteIssue { type: string; sku: string; title: string | null }

export interface Picture { src: string; srcset: string; width: number; height: number; alt: string }

export interface QuoteLine {
    sku: string;
    title: string;
    variant: string | null;
    unitPrice: Cents;
    quantity: number;
    lineTotal: Cents;
    image: Picture | null;
    url: string;
    available: number;
}

export interface QuoteShipping { zone: string; price: Cents; freeFrom: Cents | null; free: boolean }

export interface Quote {
    lines: QuoteLine[];
    issues: QuoteIssue[];
    goods: Cents;
    shipping: QuoteShipping | null;
    deliverable: boolean;
    total: Cents;
    units: number;
}

export interface Reservation { lines: CartLine[]; issues: QuoteIssue[]; expiresIn: number | null }

export interface PlacedOrder { reference: string; statusUrl: string; paymentUrl: string | null }

export interface OrderedLine { title: string; variant: string | null; quantity: number; unitPrice: Cents; lineTotal: Cents }

export interface OrderStatus {
    reference: string;
    status: string;
    test: boolean;
    paymentUrl: string | null;
    lines: OrderedLine[];
    goods: Cents;
    shipping: Cents;
    total: Cents;
    placedAt: string;
    trackingNumber: string | null;
}

export interface Order extends Omit<OrderStatus, 'paymentUrl' | 'lines'> {
    id: string;
    locale: string;
    expiresAt: string;
    paidAt: string | null;
    shippedAt: string | null;
    cancelledAt: string | null;
    email: string;
    name: string;
    phone: string | null;
    line1: string;
    line2: string | null;
    postalCode: string;
    city: string;
    region: string | null;
    country: string;
    zone: string;
    lines: (OrderedLine & { sku: string; name: string })[];
    units: number;
    transactionCode: string | null;
    hasCheckout: boolean;
    statusUrl: string;
}

export interface ShippingZone { code: string; price: Cents; freeFrom: Cents | null; enabled: boolean }

export interface Address { line1: string; postalCode: string; city: string }
