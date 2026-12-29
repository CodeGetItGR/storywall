import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { ContactLinksPart } from '@/components/designs/parts/ContactLinksPart';
import { contactPeople, contactValues } from '@/lib/designs/values/contact';
import { contactLinks } from '@/lib/invitation/contactLinks';

// Who a guest can reach: the hosts together, or each of the couple.
export function DesignContact({ section, base, words, ctx, isEditing }: SavedDrawing<'contact' | 'coupleContact'>) {
    const links = (item?: { id: string }) => {
        const person = contactPeople(section).find(({ id }) => id === item?.id);
        return person && (isEditing || contactLinks(person.fields).length > 0) && <ContactLinksPart section={section} person={person} ctx={ctx} />;
    };
    return <DesignSection {...base} values={contactValues(section, words, base.lang, isEditing)} parts={{ links }} />;
}
