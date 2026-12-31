import type { Violation } from './apiError.ts';

type Field = 'name' | 'email' | 'message';

export type ContactForm = Record<Field | 'website', string>;

type FieldError = { key?: string; max?: number; text?: string };

export const CONTACT_LIMITS: Record<Field, number> = { name: 100, email: 254, message: 4000 };

const FIELDS: Field[] = ['name', 'email', 'message'];
const SINGLE_LINE: Field[] = ['name', 'email'];
export const EMAIL = /^(?=[^@]{1,64}@)(?!\.)(?!.*\.\.)[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(?<!\.)@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export const characters = (text: string) => Array.from(text).length;

export const contactPayload = ({ name, email, message, website }: ContactForm): ContactForm => ({ name: name.trim(), email: email.trim(), message: message.trim(), website });

function fieldError(field: Field, value: string): FieldError | null {
    if (value === '') return { key: 'required' };
    if (SINGLE_LINE.includes(field) && /[\r\n]/.test(value)) return { key: 'lineBreak' };
    if (characters(value) > CONTACT_LIMITS[field]) return { key: 'tooLong', max: CONTACT_LIMITS[field] };
    if (field === 'email' && !EMAIL.test(value)) return { key: 'email' };
    return null;
}

export function contactErrors(form: ContactForm): Partial<Record<string, FieldError>> {
    const payload = contactPayload(form);
    return Object.fromEntries(FIELDS.map((field): [string, FieldError | null] => [field, fieldError(field, payload[field])]).flatMap(([field, error]) => (error ? [[field, error] as const] : [])));
}

export const serverErrors = (violations: Violation[]) =>
    violations.reduce<Record<string, FieldError>>((errors, { propertyPath, title = '' }) => (FIELDS.some((field) => field === propertyPath) && !(propertyPath in errors) ? { ...errors, [propertyPath]: { text: title } } : errors), {});
