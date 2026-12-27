import type { DesignSectionName } from '@/lib/designs/contract';
import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignText, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { personHasContent } from '@/lib/invitation/listContent';

// The parents and the godparents, from the event's saved section and the design's own words.

export const DESIGN_SECTION_OF: Record<DesignedSection['type'], DesignSectionName> = { parentsPhoto: 'parents', godparents: 'godparents' };

// The words a new section starts with, in both languages: a heading still saying them was never touched by the host,
// so the design's own shows (SectionStart.text in messages; people.test.ts keeps them equal).
export const STARTING_WORDS: Record<DesignedSection['type'], readonly string[]> = {
    parentsPhoto: ['Οι γονείς μου', 'My parents', 'Οι γονείς', 'Parents'],
    godparents: ['Οι νονοί', 'Godparents'],
};

function headingOf(section: DesignedSection): { path: string; saved: string } {
    return section.type === 'parentsPhoto'
        ? { path: 'parentsTitle', saved: section.data.parentsTitle }
        : { path: 'godparentsTitle', saved: section.data.godparentsTitle };
}

function peopleOf(section: DesignedSection): { id: string; person: { name: string }; texts: Record<string, DesignText> }[] {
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

export function peopleValues(section: DesignedSection, words: Record<string, DesignWords>, lang: 'el' | 'en', editing: boolean): DesignValues {
    const texts = ownTexts(words, lang);
    const { path, saved } = headingOf(section);
    texts.heading = { shown: STARTING_WORDS[section.type].includes(saved.trim()) ? (words.heading?.[lang] ?? saved) : saved, path };
    // The host sees every person, so a new one can be typed in; guests see the ones with something in them.
    const people = peopleOf(section).filter(({ person }) => editing || personHasContent({ id: '', ...person }));
    return { texts, items: people.map(({ id, texts: own }) => ({ id, texts: own })) };
}
