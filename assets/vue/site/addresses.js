const LOOKED_UP = ['FR'];
const MIN_TYPED = 3;
const MAX_QUERY = 200;

export const looksUp = (country) => LOOKED_UP.includes(country);

export const addressQuery = ({ line1, postalCode, city }) =>
    line1.trim().length < MIN_TYPED ? null : [line1.trim(), postalCode.replace(/\s/g, ''), city.trim()].filter(Boolean).join(' ').slice(0, MAX_QUERY);

const plain = ({ line1, postalCode, city }) =>
    `${line1}${postalCode}${city}`
        .normalize('NFD')
        .replace(/[^\p{L}\p{N}]/gu, '')
        .toLowerCase();

export function addressAdvice(form, suggestions) {
    if (suggestions.some((suggestion) => plain(suggestion) === plain(form))) return null;
    return { suggestion: suggestions[0] ?? null };
}
