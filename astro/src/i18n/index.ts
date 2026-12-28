import { en, type Strings } from './en';
import { it } from './it';

export type Lang = 'en' | 'it';
export type { Strings };

const strings: Record<Lang, Strings> = { en, it };

export const t = (lang: Lang): Strings => strings[lang];
