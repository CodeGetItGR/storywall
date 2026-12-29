import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationSection } from '@/lib/invitation/sections';

type NamesSection = Extract<InvitationSection, { type: 'coupleNames' }>;

// The couple's two names. What the design puts between them asks for the second (data-if).
export function namesValues(section: NamesSection, words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues {
    const { partnerAName, partnerBName } = section.data;
    const names = { first: { shown: partnerAName, path: 'partnerAName' }, second: { shown: partnerBName, path: 'partnerBName' } };
    return { texts: { ...ownTexts(words, lang, section), ...names }, items: [] };
}
