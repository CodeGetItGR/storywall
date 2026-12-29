import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationSection } from '@/lib/invitation/sections';

type DressCodeSection = Extract<InvitationSection, { type: 'dressCode' }>;

// The host's note and the colours they picked.
export function dressCodeValues(section: DressCodeSection, words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues {
    const { colors, note } = section.data;
    const items = colors.map((color, index) => ({ id: `color-${index}`, texts: {}, color }));
    return { texts: { ...ownTexts(words, lang, section), note: { shown: note, path: 'note' } }, items };
}
