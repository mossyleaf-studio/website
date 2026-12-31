import { createI18n } from 'vue-i18n';
import { currentLanguage } from './locale.ts';
import { countingZeroAsOne } from './plural.ts';

const files = import.meta.glob<Record<string, unknown>>(['./*/*.json', '!./*/site.json'], { eager: true, import: 'default' });

const messages: Record<string, Record<string, Record<string, unknown>>> = {};
for (const [path, content] of Object.entries(files)) {
    const [, language, namespace] = path.match(/^\.\/([a-z]{2})\/([a-zA-Z-]+)\.json$/) as RegExpMatchArray & [string, string, string];
    messages[language] = { ...messages[language], [namespace]: content };
}

export const i18n = createI18n({
    legacy: false,
    locale: currentLanguage(),
    fallbackLocale: 'en',
    messages,
    pluralRules: { fr: countingZeroAsOne },
});

export const t = (key: string): string => i18n.global.t(key);
