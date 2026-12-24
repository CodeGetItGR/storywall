'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { personHasContent } from '@/lib/invitation/listContent';
import { canAddListItem, deleteListItem } from '@/lib/invitation/listEdits';
import { newSectionId } from '@/lib/invitation/newSection';
import type { SectionType } from '@/lib/invitation/sections';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import { addPerson, namePerson, setupPeople, type SetupPeopleList } from '@/lib/invitationSetup/sectionEdits';

// The id of a person's field, so a new one can get the cursor.
export const setupPersonFieldId = (id: string) => `setup-person-${id}`;

const focusPerson = (id: string) => window.document.getElementById(setupPersonFieldId(id))?.focus();

const SECTIONS = { sponsors: 'weddingSponsors', godparents: 'godparents' } as const satisfies Record<SetupPeopleList, SectionType>;

// The wedding's sponsors or the godparents in the setup wizard: one field a person, always at least one. A person keeps their photo,
// which only the editor shows. People left empty are dropped when the form is saved.
export function useInvitationSetupPeople(draft: InvitationSetupDraft, list: SetupPeopleList) {
    const { store } = draft;
    const section = extraFormSection(draft.document, SECTIONS[list]);
    const sectionId = section?.id ?? '';
    const saved = setupPeople(section);
    // Stands in for a section with nobody in it, and reaches the invitation once something is typed.
    const [blank] = useState(() => ({ id: newSectionId(), name: '' }));
    const people = saved.length > 0 ? saved : [blank];
    const emptyId = people.find((person) => !personHasContent(person as never))?.id;
    const addButton = useRef<HTMLButtonElement>(null);
    // The person to put the cursor in, once their field is drawn.
    const [focus, setFocus] = useState<string | null>(null);
    useEffect(() => {
        if (focus) focusPerson(focus);
    }, [focus]);

    const setName = useCallback((id: string, name: string) => store.getState().sync(namePerson(sectionId, list, id, name)), [list, sectionId, store]);

    // While someone's field is still empty, that is the new one.
    const add = useCallback(() => {
        if (emptyId) {
            focusPerson(emptyId);
            return;
        }
        const id = newSectionId();
        store.getState().sync(addPerson(sectionId, list, id));
        setFocus(id);
    }, [emptyId, list, sectionId, store]);

    const remove = useCallback(
        (id: string) => {
            store.getState().sync(deleteListItem(sectionId, list, id));
            // The bin is gone with its row.
            addButton.current?.focus();
        },
        [list, sectionId, store],
    );

    return {
        people,
        canAdd: emptyId !== undefined || (section !== null && canAddListItem(section, list)),
        canRemove: people.length > 1,
        addButton,
        setName,
        add,
        remove,
    };
}
