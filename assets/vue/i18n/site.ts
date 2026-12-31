import { createI18n } from 'vue-i18n';
import { countingZeroAsOne } from './plural.ts';
import en from './en/site.json';
import fr from './fr/site.json';

export const createSiteI18n = (locale: string) =>
    createI18n({
        legacy: false,
        locale,
        fallbackLocale: 'en',
        messages: { en, fr },
        pluralRules: { fr: countingZeroAsOne },
    });
