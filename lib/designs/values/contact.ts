import type { DesignWords } from '@/lib/designs/format';
import type { DesignItem, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { type ContactFields, contactLinks } from '@/lib/invitation/contactLinks';
import type { InvitationSection } from '@/lib/invitation/sections';

export type ContactSection = Extract<InvitationSection, { type: 'contact' | 'coupleContact' }>;
export type ContactPerson = { id: string; partner?: 'partnerA' | 'partnerB'; name: string; fields: ContactFields };

// Who can be reached: the hosts together, or each of the couple by name.
export function contactPeople(section: ContactSection): ContactPerson[] {
    if (section.type === 'contact') return [{ id: 'contact', name: '', fields: section.data }];
    return (['partnerA', 'partnerB'] as const).map((partner) => ({
        id: partner,
        partner,
        name: section.data[partner].name,
        fields: section.data[partner],
    }));
}

// The names. The ways to reach each one are a part of the app (ContactLinksPart).
export function contactValues(section: ContactSection, words: Record<string, DesignWords>, lang: 'el' | 'en', isHost: boolean): DesignValues {
    const nameOf = ({ partner, name }: ContactPerson): DesignItem['texts'] => (partner ? { name: { shown: name, path: `${partner}.name` } } : {});
    const items = contactPeople(section)
        // Guests see whoever has a name or can be reached.
        .filter(({ name, fields }) => isHost || name.trim() !== '' || contactLinks(fields).length > 0)
        .map((person) => ({ id: person.id, texts: nameOf(person) }));
    return { texts: ownTexts(words, lang, section), items };
}
