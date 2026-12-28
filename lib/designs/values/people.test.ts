import { describe, expect, it } from 'vitest';

import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';
import { createSection } from '@/lib/invitation/newSection';

const WORDS = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };

function section(type: PeopleSection['type'], change: (section: PeopleSection) => void = () => {}): PeopleSection {
    let next = 0;
    const made = createSection(
        type,
        'BAPTISM',
        () => `id-${next++}`,
        (key) => (key === 'myParents' ? 'Οι γονείς μου' : key === 'godparents' ? 'Οι νονοί' : ''),
    ) as PeopleSection;
    change(made);
    return made;
}

describe('peopleValues', () => {
    it('shows the design’s heading while the app’s own starting words are saved, in the viewer’s language', () => {
        expect(peopleValues(section('parentsPhoto'), WORDS, 'el', false).texts.heading).toMatchObject({
            shown: 'Ο θίασός μας',
            path: 'parentsTitle',
        });
        expect(peopleValues(section('parentsPhoto'), WORDS, 'en', false).texts.heading.shown).toBe('Our troupe');
        expect(peopleValues(section('godparents'), WORDS, 'el', false).texts.heading).toMatchObject({
            shown: 'Ο θίασός μας',
            path: 'godparentsTitle',
        });
    });

    it('shows what the host wrote, and nothing where they emptied it', () => {
        const named = (title: string) => section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentsTitle = title));
        expect(peopleValues(named('Μαμά και μπαμπάς'), WORDS, 'en', false).texts.heading.shown).toBe('Μαμά και μπαμπάς');
        expect(peopleValues(named(''), WORDS, 'en', false).texts.heading.shown).toBe('');
    });

    it('shows the design’s other texts, and where the host’s own would be saved', () => {
        expect(peopleValues(section('parentsPhoto'), WORDS, 'el', true).texts.hint).toMatchObject({ shown: 'Πατήστε τους!', path: 'texts.hint' });
    });

    it('leaves out a person with nothing in it for guests, and keeps it for the host', () => {
        const parents = section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentA.name = 'Σταύρος'));
        expect(peopleValues(parents, WORDS, 'el', false).items.map(({ id }) => id)).toEqual(['parentA']);
        expect(peopleValues(parents, WORDS, 'el', true).items.map(({ id }) => id)).toEqual(['parentA', 'parentB']);
    });

    it('keeps a person with only a photo', () => {
        const photo = { source: 'media', mediaId: 'photo-1' } as const;
        const parents = section('parentsPhoto', (one) => one.type === 'parentsPhoto' && (one.data.parentB.photo = photo));
        expect(peopleValues(parents, WORDS, 'el', false).items.map(({ id }) => id)).toEqual(['parentB']);
    });

    it('says where each text of a person is saved', () => {
        const [first] = peopleValues(section('godparents'), WORDS, 'el', true).items;
        expect(first.texts.name.path).toBe(`godparents.${first.id}.name`);
        const parents = section('parentsPhoto', (one) => {
            if (one.type === 'parentsPhoto') one.data.parentA = { name: 'Σταύρος', label: 'Μπαμπάς' };
        });
        expect(peopleValues(parents, WORDS, 'el', false).items).toEqual([
            {
                id: 'parentA',
                texts: { name: { shown: 'Σταύρος', path: 'parentA.name' }, label: { shown: 'Μπαμπάς', path: 'parentA.label' } },
            },
        ]);
    });
});
