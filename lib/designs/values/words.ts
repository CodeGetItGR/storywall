import type { DesignWords } from '@/lib/designs/format';
import type { DesignText } from '@/lib/designs/values/types';

// The design's own texts of a section, in one language.
export function ownTexts(words: Record<string, DesignWords>, lang: 'el' | 'en'): Record<string, DesignText> {
    return Object.fromEntries(Object.entries(words).map(([name, text]) => [name, { shown: text[lang] }]));
}
