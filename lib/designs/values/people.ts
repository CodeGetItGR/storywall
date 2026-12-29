import type { DesignWords } from '@/lib/designs/format';
import type { DesignItem, DesignPhoto, DesignText, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { personHasContent } from '@/lib/invitation/listContent';
import type { ImageRef } from '@/lib/invitation/primitives';
import { partnerHasContent } from '@/lib/invitation/sectionContent';
import type { InvitationSection } from '@/lib/invitation/sections';

// The parents, the godparents, the couple and the best men, from the event's saved section and the design's own words.
export type PeopleSection = Extract<InvitationSection, { type: 'parentsPhoto' | 'godparents' | 'coupleProfiles' | 'weddingSponsors' }>;

type Person = { name: string; photo?: ImageRef };
// path: where a person is saved. isShown: guests see the ones with something in them.
type Saved = Pick<DesignItem, 'id' | 'turn'> & { path: string; person: Person; isShown: boolean; texts: Record<string, DesignText> };

// One of a list that the host adds to.
const oneOf = (list: string, person: Person & { id: string }): Saved => ({
    id: person.id,
    path: `${list}.${person.id}`,
    person,
    isShown: personHasContent(person),
    texts: { name: { shown: person.name, path: `${list}.${person.id}.name` } },
});

// The two parents and the two partners are always there for the host. So each has a turn of their own: a guest who sees only
// the second sees them in the look that the host did.
function peopleOf(section: PeopleSection, isHost: boolean): Saved[] {
    switch (section.type) {
        case 'godparents':
            return section.data.godparents.map((person) => oneOf('godparents', person));
        case 'weddingSponsors':
            return section.data.sponsors.map((person) => oneOf('sponsors', person));
        case 'parentsPhoto':
            return (['parentA', 'parentB'] as const).map((id, turn) => {
                const person = section.data[id];
                const texts = { name: { shown: person.name, path: `${id}.name` }, label: { shown: person.label, path: `${id}.label` } };
                return { id, turn, path: id, person, isShown: personHasContent({ ...person, id }), texts };
            });
        case 'coupleProfiles':
            return (['partnerA', 'partnerB'] as const).map((id, turn) => {
                const person = section.data[id];
                const { name, role, familyLabel, familyNames } = person;
                const texts = {
                    name: { shown: name, path: `${id}.name` },
                    role: { shown: role, path: `${id}.role` },
                    // «Family» says nothing to a guest without its names.
                    familyLabel: { shown: isHost || familyNames.trim() ? familyLabel : '', path: `${id}.familyLabel` },
                    family: { shown: familyNames, path: `${id}.familyNames` },
                };
                return { id, turn, path: id, person, isShown: partnerHasContent(person), texts };
            });
    }
}

// photoOf: a person's photo as a page shows it, or its empty place while the host edits.
export function peopleValues(
    section: PeopleSection,
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    isHost: boolean,
    photoOf?: (person: Person, path: string) => DesignPhoto | undefined,
): DesignValues {
    // The host sees every person, so a new one can be typed in.
    const people = peopleOf(section, isHost).filter(({ isShown }) => isHost || isShown);
    const items = people.map(({ id, turn, path, person, texts }) => ({ id, turn, texts, photo: photoOf?.(person, `${path}.photo`) }));
    return { texts: ownTexts(words, lang, section), items };
}
