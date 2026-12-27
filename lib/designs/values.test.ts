import { describe, expect, it } from 'vitest';

import { type DesignedSection, designValues, STARTING_WORDS } from '@/lib/designs/values';
import { createSection } from '@/lib/invitation/newSection';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const WORDS = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };

function section(type: DesignedSection['type'], change: (section: DesignedSection) => void = () => {}): DesignedSection {
    let next = 0;
    const made = createSection(
        type,
        'BAPTISM',
        () => `id-${next++}`,
        (key) => (key === 'myParents' ? 'Οι γονείς μου' : key === 'godparents' ? 'Οι νονοί' : ''),
    ) as DesignedSection;
    change(made);
    return made;
}

describe('designValues', () => {
    it('shows the design’s heading while the app’s own starting words are saved, in the viewer’s language', () => {
        expect(designValues(section('parentsPhoto'), WORDS, 'el', false).texts.heading).toEqual({ shown: 'Ο θίασός μας', path: 'parentsTitle' });
        expect(designValues(section('parentsPhoto'), WORDS, 'en', false).texts.heading.shown).toBe('Our troupe');
        expect(designValues(section('godparents'), WORDS, 'el', false).texts.heading).toEqual({ shown: 'Ο θίασός μας', path: 'godparentsTitle' });
    });

    it('shows what the host wrote, and nothing where they emptied it', () => {
        const named = (title: string) => section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentsTitle = title));
        expect(designValues(named('Μαμά και μπαμπάς'), WORDS, 'en', false).texts.heading.shown).toBe('Μαμά και μπαμπάς');
        expect(designValues(named(''), WORDS, 'en', false).texts.heading.shown).toBe('');
    });

    it('shows the design’s other texts, which have no place of their own yet', () => {
        expect(designValues(section('parentsPhoto'), WORDS, 'el', true).texts.hint).toEqual({ shown: 'Πατήστε τους!' });
    });

    it('leaves out a person with nothing in it for guests, and keeps it for the host', () => {
        const parents = section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentA.name = 'Σταύρος'));
        expect(designValues(parents, WORDS, 'el', false).items.map(({ id }) => id)).toEqual(['parentA']);
        expect(designValues(parents, WORDS, 'el', true).items.map(({ id }) => id)).toEqual(['parentA', 'parentB']);
    });

    it('keeps a person with only a photo', () => {
        const photo = { source: 'media', mediaId: 'photo-1' } as const;
        const parents = section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentB.photo = photo));
        expect(designValues(parents, WORDS, 'el', false).items.map(({ id }) => id)).toEqual(['parentB']);
    });

    it('says where each text of a person is saved', () => {
        const [first] = designValues(section('godparents'), WORDS, 'el', true).items;
        expect(first.texts.name.path).toBe(`godparents.${first.id}.name`);
        const parents = section('parentsPhoto', (one) => {
            if (one.type === 'parentsPhoto') one.data.parentA = { name: 'Σταύρος', label: 'Μπαμπάς' };
        });
        expect(designValues(parents, WORDS, 'el', false).items).toEqual([
            {
                id: 'parentA',
                texts: { name: { shown: 'Σταύρος', path: 'parentA.name' }, label: { shown: 'Μπαμπάς', path: 'parentA.label' } },
            },
        ]);
    });
});

// The words are in the messages too; if those change, a heading nobody touched would stop taking the design's.
it('knows the starting words of both languages', () => {
    const { text: greek } = el.SectionStart;
    const { text: english } = en.SectionStart;
    expect([...STARTING_WORDS.parentsPhoto].sort()).toEqual([greek.parents, greek.myParents, english.parents, english.myParents].sort());
    expect([...STARTING_WORDS.godparents].sort()).toEqual([greek.godparents, english.godparents].sort());
});
