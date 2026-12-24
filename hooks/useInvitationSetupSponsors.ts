'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { personHasContent } from '@/lib/invitation/listContent';
import { canAddListItem, deleteListItem } from '@/lib/invitation/listEdits';
import { newSectionId } from '@/lib/invitation/newSection';
import { addSponsor, nameSponsor } from '@/lib/invitationSetup/sectionEdits';

// The id of a person's field, so a new one can get the cursor.
export const setupSponsorFieldId = (id: string) => `setup-sponsor-${id}`;

const focusSponsor = (id: string) => window.document.getElementById(setupSponsorFieldId(id))?.focus();

// The wedding's sponsors in the setup wizard: one field a person, always at least one. A person keeps their photo,
// which only the editor shows. People left empty are dropped when the form is saved.
export function useInvitationSetupSponsors(draft: InvitationSetupDraft) {
    const { store } = draft;
    const { section, sectionId } = useInvitationSetupSection(draft, 'weddingSponsors');
    const saved = section?.data.sponsors ?? [];
    // Stands in for a section with nobody in it, and reaches the invitation once something is typed.
    const [blank] = useState(() => ({ id: newSectionId(), name: '' }));
    const people = saved.length > 0 ? saved : [blank];
    const emptyId = people.find((person) => !personHasContent(person))?.id;
    const addButton = useRef<HTMLButtonElement>(null);
    // The person to put the cursor in, once their field is drawn.
    const [focus, setFocus] = useState<string | null>(null);
    useEffect(() => {
        if (focus) focusSponsor(focus);
    }, [focus]);

    const setName = useCallback((id: string, name: string) => store.getState().sync(nameSponsor(sectionId, id, name)), [sectionId, store]);

    // While someone's field is still empty, that is the new one.
    const add = useCallback(() => {
        if (emptyId) {
            focusSponsor(emptyId);
            return;
        }
        const id = newSectionId();
        store.getState().sync(addSponsor(sectionId, id));
        setFocus(id);
    }, [emptyId, sectionId, store]);

    const remove = useCallback(
        (id: string) => {
            store.getState().sync(deleteListItem(sectionId, 'sponsors', id));
            // The bin is gone with its row.
            addButton.current?.focus();
        },
        [sectionId, store],
    );

    return {
        people,
        canAdd: emptyId !== undefined || (section !== undefined && canAddListItem(section, 'sponsors')),
        canRemove: people.length > 1,
        addButton,
        setName,
        add,
        remove,
    };
}
