import type { DesignWords } from '@/lib/designs/format';
import type { DesignPhoto, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationSection } from '@/lib/invitation/sections';

type BabySection = Extract<InvitationSection, { type: 'baby' }>;

// The baby's name, a few words of theirs and their photo.
export function babyValues(section: BabySection, words: Record<string, DesignWords>, lang: 'el' | 'en', photo?: DesignPhoto): DesignValues {
    const { babyName, babyMessage } = section.data;
    const texts = {
        ...ownTexts(words, lang, section),
        name: { shown: babyName, path: 'babyName' },
        message: { shown: babyMessage, path: 'babyMessage' },
    };
    return { texts, photo, items: [] };
}
