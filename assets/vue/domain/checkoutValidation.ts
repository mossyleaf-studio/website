import { EMAIL, characters } from './contactForm.ts';
import type { Violation } from './apiError.ts';
import type { Cents } from './cents.ts';
import type { CartLine } from './salesTypes.ts';

type TextField = 'email' | 'name' | 'phone' | 'line1' | 'line2' | 'postalCode' | 'city' | 'region';

export interface Delivery extends Record<TextField, string> { terms: boolean }

type FieldError = { key?: string; max?: number; text?: string };

export const CHECKOUT_LIMITS: Record<TextField, number> = { email: 254, name: 120, phone: 32, line1: 120, line2: 120, postalCode: 16, city: 80, region: 80 };
export const CHECKOUT_FIELDS = ['email', 'name', 'phone', 'line1', 'line2', 'postalCode', 'city', 'country', 'region', 'terms'];

const POSTAL_CODES: Partial<Record<string, RegExp>> = { FR: /^(?:0[1-9]|[1-9]\d) ?\d{3}$/, MC: /^980 ?\d{2}$/ };
const PHONE = /^\+?(?:[\s()./-]*\d){6,15}[\s()./-]*$/;

const REQUIRED: string[] = ['email', 'name', 'line1', 'postalCode', 'city'];
const TEXTS: TextField[] = ['email', 'name', 'phone', 'line1', 'line2', 'postalCode', 'city', 'region'];

export const needsRegion = (zone: string | null | undefined) => zone === 'world';

export const emptyDelivery = (): Delivery => ({ email: '', name: '', phone: '', line1: '', line2: '', postalCode: '', city: '', region: '', terms: false });

const optional = (text: string) => text.trim() || null;

export const orderPayload = (form: Delivery, { lines, country, expectedTotal, zone, cart }: { lines: readonly CartLine[]; country: string | null; expectedTotal: Cents; zone?: string | null; cart?: string | null }) => ({
    lines: lines.map(({ sku, quantity }) => ({ sku, quantity })),
    cart: cart ?? undefined,
    country,
    expectedTotal,
    email: form.email.trim(),
    name: form.name.trim(),
    phone: optional(form.phone),
    line1: form.line1.trim(),
    line2: optional(form.line2),
    postalCode: form.postalCode.trim(),
    city: form.city.trim(),
    region: needsRegion(zone) ? optional(form.region) : null,
    terms: form.terms,
});

function textError(field: TextField, value: string, required: boolean, country: string | null): FieldError | null {
    if (value === '') return required ? { key: 'form.required' } : null;
    if (/[\u0000-\u001f\u007f\u2028\u2029]/u.test(value)) return { key: 'form.lineBreak' };
    if (characters(value) > CHECKOUT_LIMITS[field]) return { key: 'form.tooLong', max: CHECKOUT_LIMITS[field] };
    if (field === 'email' && !EMAIL.test(value)) return { key: 'form.email' };
    if (field === 'phone' && !PHONE.test(value)) return { key: 'checkout.errors.phone' };
    if (field === 'postalCode' && country !== null && POSTAL_CODES[country]?.test(value) === false) return { key: `checkout.errors.postalCode.${country}` };
    return null;
}

export function checkoutErrors(form: Delivery, { country, zone }: { country: string | null; zone?: string | null }): Partial<Record<string, FieldError>> {
    const region = needsRegion(zone);
    const errors: [string, FieldError | null][] = TEXTS.filter((field) => field !== 'region' || region).map((field): [string, FieldError | null] => [field, textError(field, form[field].trim(), REQUIRED.includes(field) || field === 'region', country)]);
    errors.push(['country', country ? null : { key: 'checkout.errors.country' }], ['terms', form.terms ? null : { key: 'checkout.errors.terms' }]);

    return Object.fromEntries(errors.flatMap(([field, error]) => (error ? [[field, error] as const] : [])));
}

export const serverErrors = (violations: Violation[]) =>
    violations.reduce<Record<string, FieldError>>((errors, { propertyPath, title = '' }) => (CHECKOUT_FIELDS.includes(propertyPath) && !(propertyPath in errors) ? { ...errors, [propertyPath]: { text: title } } : errors), {});

export const firstInvalid = (errors: Partial<Record<string, unknown>>) => CHECKOUT_FIELDS.find((field) => field in errors) ?? null;
