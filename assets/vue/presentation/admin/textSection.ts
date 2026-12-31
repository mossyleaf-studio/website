import type { Texts } from '../../domain/contentTypes.ts';

type TextKey = { [K in keyof Texts]: Texts[K] extends string ? K : never }[keyof Texts];
type Translated = { [K in TextKey]: `${K}Fr` extends TextKey ? K : never }[TextKey];

export type TextField = {
    name: string;
    label: string;
    max: number;
    rows?: number;
    hint?: string;
    markdown?: boolean;
    optional?: boolean;
    ownDefault?: boolean;
} & ({ localized: true; source: Translated } | { localized?: false; source: TextKey });

export interface Preview { href: string; label: string }

export interface TextSectionData { section: string; title: string; preview?: Preview | null; fields: TextField[] }
