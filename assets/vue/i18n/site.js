import { createI18n } from 'vue-i18n';
import { countingZeroAsOne } from './plural.js';
import en from './en/site.json';
import fr from './fr/site.json';

export const createSiteI18n = (locale) =>
    createI18n({
        legacy: false,
        locale,
        fallbackLocale: 'en',
        messages: { en, fr },
        pluralRules: { fr: countingZeroAsOne },
    });
