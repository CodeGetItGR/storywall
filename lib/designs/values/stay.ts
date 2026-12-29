import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { stayHasContent } from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

export type StaySection = Extract<InvitationSection, { type: 'accommodation' }>;

// The places to stay, each with its name and address. How to reach one is a part of the app (LinksPart).
export function stayValues(section: StaySection, words: Record<string, DesignWords>, lang: 'el' | 'en', isEditing: boolean): DesignValues {
    const { subtitle, items } = section.data;
    return {
        texts: { ...ownTexts(words, lang, section), subtitle: { shown: subtitle, path: 'subtitle' } },
        // The host sees every place, so a new one can be typed in; guests see the ones with something in them.
        items: items
            .filter((item) => isEditing || stayHasContent(item))
            .map(({ id, name, address }) => ({
                id,
                texts: { name: { shown: name, path: `items.${id}.name` }, address: { shown: address, path: `items.${id}.address` } },
            })),
    };
}
