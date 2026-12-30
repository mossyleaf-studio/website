export function countryName(code, locale) {
    try {
        return new Intl.DisplayNames(locale, { type: 'region' }).of(code) ?? code;
    } catch {
        return code;
    }
}
