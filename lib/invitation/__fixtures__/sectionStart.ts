import type { SectionCopy, SectionTextKey } from '@/lib/invitation/newSection';
import { sectionHint, type SectionHinter } from '@/lib/invitation/sectionHints';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

// The approved start texts and hints from the real message files, as the hooks read them (KAN-294).
type Locale = 'el' | 'en';
const MESSAGES = { el, en };

function at(tree: unknown, key: string): string {
    const value = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], tree);
    if (typeof value !== 'string') throw new Error(`No message at ${key}`);
    return value;
}

export function sectionCopy(locale: Locale): SectionCopy {
    return Object.assign((key: SectionTextKey) => at(MESSAGES[locale].SectionStart.text, key), { dateLanguage: locale });
}

export function sectionHinter(locale: Locale, eventType: string): SectionHinter {
    return (section, path) => {
        const hint = sectionHint(section, path, eventType);
        if (!hint) return undefined;
        if ('time' in hint) return hint.time;
        return 'text' in hint ? at(MESSAGES[locale].SectionStart.text, hint.text) : at(MESSAGES[locale].SectionStart.hints, hint.key);
    };
}
