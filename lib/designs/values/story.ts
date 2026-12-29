import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { InvitationSection } from '@/lib/invitation/sections';

type StorySection = Extract<InvitationSection, { type: 'ourStoryProposal' }>;

// What the titles of a new section say (newSection.ts and SectionStart.text in messages; story.test.ts keeps them equal).
const STARTING_WORDS = {
    block1Title: ['Our Story'],
    block1Subtitle: ['Η γνωριμία μας', 'How we met'],
    block2Title: ['The proposal'],
    block2Subtitle: ['Η πρόταση', 'The proposal'],
};

// How the couple met and the proposal. Both start with titles, so guests see the ones that the host wrote something in.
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
        .filter(({ id, texts }) => isHost || texts.text.shown.trim() || isWritten(section, `${id}Title`) || isWritten(section, `${id}Subtitle`));
    return { texts: ownTexts(words, lang, section), items };
}

function isWritten(section: StorySection, field: keyof typeof STARTING_WORDS): boolean {
    const title = section.data[field].trim();
    return title !== '' && !STARTING_WORDS[field].includes(title);
}
