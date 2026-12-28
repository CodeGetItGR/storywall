import type { DesignWords } from '@/lib/designs/format';
import { headingText } from '@/lib/designs/values/headings';
import type { DesignText } from '@/lib/designs/values/types';
import type { InvitationSection } from '@/lib/invitation/sections';
import { readTextField } from '@/lib/invitation/textEditing';

// The design's own texts of a section, in one language. With the saved section, what the host wrote over them, in every
// language, and where each is saved.
export function ownTexts(words: Record<string, DesignWords>, lang: 'el' | 'en', section?: InvitationSection): Record<string, DesignText> {
    const texts = Object.entries(words).map(([name, text]): [string, DesignText] => {
        if (!section) return [name, { shown: text[lang] }];
        const path = `texts.${name}`;
        return [name, { shown: readTextField(section, path) ?? text[lang], path, hint: text[lang] }];
    });
    const heading = section && headingText(section, words.heading, lang);
    return { ...Object.fromEntries(texts), ...(heading && { heading }) };
}
