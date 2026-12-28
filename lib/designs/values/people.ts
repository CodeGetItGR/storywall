import type { DesignWords } from '@/lib/designs/format';
import type { DesignText, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { personHasContent } from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

// The parents and the godparents, from the event's saved section and the design's own words.
export type PeopleSection = Extract<InvitationSection, { type: 'parentsPhoto' | 'godparents' }>;

function peopleOf(section: PeopleSection): { id: string; person: { name: string }; texts: Record<string, DesignText> }[] {
    if (section.type === 'godparents') {
        return section.data.godparents.map((person) => ({
            id: person.id,
            person,
            texts: { name: { shown: person.name, path: `godparents.${person.id}.name` } },
        }));
    }
    return (['parentA', 'parentB'] as const).map((id) => {
        const person = section.data[id];
        return { id, person, texts: { name: { shown: person.name, path: `${id}.name` }, label: { shown: person.label, path: `${id}.label` } } };
    });
}

export function peopleValues(section: PeopleSection, words: Record<string, DesignWords>, lang: 'el' | 'en', editing: boolean): DesignValues {
    // The host sees every person, so a new one can be typed in; guests see the ones with something in them.
    const people = peopleOf(section).filter(({ person }) => editing || personHasContent({ id: '', ...person }));
    return { texts: ownTexts(words, lang, section), items: people.map(({ id, texts: own }) => ({ id, texts: own })) };
}
