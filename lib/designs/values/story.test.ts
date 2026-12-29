import { describe, expect, it } from 'vitest';

import { storyValues } from '@/lib/designs/values/story';
import { createSection } from '@/lib/invitation/newSection';
import type { InvitationSection } from '@/lib/invitation/sections';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

type Story = Extract<InvitationSection, { type: 'ourStoryProposal' }>;
const MESSAGES = { el: el.SectionStart.text, en: en.SectionStart.text } as Record<'el' | 'en', Record<string, string>>;

const story = (data: Partial<Story['data']>, lang: 'el' | 'en' = 'el') => {
    const section = createSection(
        'ourStoryProposal',
        'WEDDING',
        () => 'id-1',
        (key) => MESSAGES[lang][key] ?? '',
    ) as Story;
    return { ...section, data: { ...section.data, ...data } };
};
const toldTo = (viewer: 'guest' | 'host', section: Story) =>
    storyValues(section, {}, 'el', viewer === 'host').items?.map(({ id, turn }) => [id, turn]);

describe('storyValues', () => {
    it.each(['el', 'en'] as const)('tells guests nothing of a story as a new section has it, made in %s', (lang) => {
        expect(toldTo('guest', story({}, lang))).toEqual([]);
        expect(toldTo('host', story({}, lang))).toEqual([
            ['block1', 0],
            ['block2', 1],
        ]);
    });

    it('tells the one with a text, in its own look', () => {
        expect(toldTo('guest', story({ block2Body: 'Στη Σαντορίνη.' }))).toEqual([['block2', 1]]);
    });

    // As on any other theme, where guests read the titles of both
    it.each([{ block2Title: 'Η πρόταση' }, { block2Subtitle: 'Σαντορίνη, 15 Αυγούστου 2025' }])(
        'tells one without a text when the host wrote %o',
        (own) => {
            expect(toldTo('guest', story({ block1Body: 'Σε ένα πάρτι.', ...own }))).toEqual([
                ['block1', 0],
                ['block2', 1],
            ]);
        },
    );

    it('doesn’t tell one whose titles the host emptied', () => {
        expect(toldTo('guest', story({ block1Body: 'Σε ένα πάρτι.', block2Title: '', block2Subtitle: ' ' }))).toEqual([['block1', 0]]);
    });
});
