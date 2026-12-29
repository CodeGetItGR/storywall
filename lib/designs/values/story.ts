import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationSection } from '@/lib/invitation/sections';

type StorySection = Extract<InvitationSection, { type: 'ourStoryProposal' }>;

// How the couple met and the proposal. Both start with a title, so guests see the ones that the host wrote.
export function storyValues(section: StorySection, words: Record<string, DesignWords>, lang: 'el' | 'en', isHost: boolean): DesignValues {
    const items = (['block1', 'block2'] as const)
        .map((id, turn) => ({
            id,
            turn,
            texts: {
                title: { shown: section.data[`${id}Title`], path: `${id}Title` },
                subtitle: { shown: section.data[`${id}Subtitle`], path: `${id}Subtitle` },
                text: { shown: section.data[`${id}Body`], path: `${id}Body` },
            },
        }))
        .filter(({ texts }) => isHost || texts.text.shown.trim());
    return { texts: ownTexts(words, lang, section), items };
}
