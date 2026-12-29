import { en, type Strings } from './en';
import { it } from './it';

export type Lang = 'en' | 'it';
export type { Strings };

const strings: Record<Lang, Strings> = { en, it };

export const t = (lang: Lang): Strings => strings[lang];

/** each language's page */
export const home: Record<Lang, string> = { en: '/', it: '/it/' };

/** the languages as Open Graph writes them */
export const ogLocale: Record<Lang, string> = { en: 'en_US', it: 'it_IT' };
