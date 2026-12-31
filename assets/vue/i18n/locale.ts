export const LANGUAGES = [
    { value: 'en', label: 'English', intl: 'en-GB' },
    { value: 'fr', label: 'Français', intl: 'fr-FR' },
];

const DEFAULT_LANGUAGE = 'en';
const ONE_YEAR = 60 * 60 * 24 * 365;

export function currentLanguage() {
    const language = (globalThis as { document?: { body?: HTMLElement } }).document?.body?.dataset['locale'];
    return LANGUAGES.some((known) => known.value === language) ? language as string : DEFAULT_LANGUAGE;
}

export function chooseLanguage(language: string) {
    document.cookie = `locale=${language}; path=/; max-age=${ONE_YEAR}; SameSite=Lax`;
    window.location.reload();
}

export function intlLocale() {
    return (LANGUAGES.find((known) => known.value === currentLanguage()) as (typeof LANGUAGES)[number]).intl;
}

export function dateFormat(options: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat(intlLocale(), options);
}
