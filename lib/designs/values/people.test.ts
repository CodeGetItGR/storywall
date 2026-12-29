import { describe, expect, it } from 'vitest';

import { type PeopleSection, peopleValues } from '@/lib/designs/values/people';
import { createSection } from '@/lib/invitation/newSection';

const WORDS = { heading: { el: 'Ο θίασός μας', en: 'Our troupe' }, hint: { el: 'Πατήστε τους!', en: 'Tap them!' } };

const STARTS: Record<string, string> = {
    myParents: 'Οι γονείς μου',
    godparents: 'Οι νονοί',
    bride: 'Η νύφη',
    groom: 'Ο γαμπρός',
    family: 'Οικογένεια',
};

function section(type: PeopleSection['type'], change: (section: PeopleSection) => void = () => {}): PeopleSection {
    let next = 0;
    const made = createSection(
        type,
        'BAPTISM',
        () => `id-${next++}`,
        (key) => STARTS[key] ?? '',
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
                turn: 0,
                texts: { name: { shown: 'Σταύρος', path: 'parentA.name' }, label: { shown: 'Μπαμπάς', path: 'parentA.label' } },
            },
        ]);
    });
});

describe('the couple', () => {
    const couple = (more: { partnerA?: object; partnerB?: object } = {}) =>
        section('coupleProfiles', (one) => {
            if (one.type !== 'coupleProfiles') return;
            Object.assign(one.data.partnerA, more.partnerA);
            Object.assign(one.data.partnerB, more.partnerB);
        });

    it('has who each is, and their family', () => {
        const [bride] = peopleValues(couple({ partnerA: { name: 'Μαρία', familyNames: 'Πέτρος & Σοφία' } }), WORDS, 'el', false).items;
        expect(bride).toMatchObject({
            id: 'partnerA',
            texts: {
                name: { shown: 'Μαρία', path: 'partnerA.name' },
                role: { shown: 'Η νύφη', path: 'partnerA.role' },
                familyLabel: { shown: 'Οικογένεια', path: 'partnerA.familyLabel' },
                family: { shown: 'Πέτρος & Σοφία', path: 'partnerA.familyNames' },
            },
        });
    });

    it('says «family» to guests only over its names, and to the host always', () => {
        const label = (isHost: boolean) => peopleValues(couple({ partnerA: { name: 'Μαρία' } }), WORDS, 'el', isHost).items[0].texts.familyLabel.shown;
        expect([label(false), label(true)]).toEqual(['', 'Οικογένεια']);
    });

    // The host sees both, so the look a guest sees is the one that the host saw.
    it('leaves out whoever has nothing, and the other keeps their own look', () => {
        const items = (more: object) => peopleValues(couple(more), WORDS, 'el', false).items.map(({ id, turn }) => [id, turn]);
        expect(items({})).toEqual([]);
        expect(items({ partnerB: { name: 'Γιάννης' } })).toEqual([['partnerB', 1]]);
        expect(items({ partnerA: { familyNames: 'Πέτρος & Σοφία' }, partnerB: { photo: { source: 'media', mediaId: 'a' } } })).toHaveLength(2);
        expect(peopleValues(couple(), WORDS, 'el', true).items).toHaveLength(2);
    });

    it('keeps its heading with the design’s own texts, having none before', () => {
        expect(peopleValues(couple(), WORDS, 'en', false).texts.heading).toMatchObject({ shown: 'Our troupe', path: 'texts.heading' });
    });
});

it('names the best men and where each is saved', () => {
    const sponsors = section('weddingSponsors', (one) => {
        if (one.type === 'weddingSponsors') one.data.sponsors = [{ id: 'k1', name: 'Κώστας' }, { id: 'k2', name: '' }];
    });
    expect(peopleValues(sponsors, WORDS, 'el', false).items).toMatchObject([
        { id: 'k1', texts: { name: { shown: 'Κώστας', path: 'sponsors.k1.name' } } },
    ]);
    expect(peopleValues(sponsors, WORDS, 'el', true).items).toHaveLength(2);
});
