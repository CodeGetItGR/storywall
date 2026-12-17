'use client';

import { useCallback, useMemo, useRef } from 'react';

import { type AddedElementKind, addedElementKinds, appendElement, newAddedElement } from '@/lib/invitation/addedElements';
import type { SectionEdit } from '@/lib/invitation/sectionActions';
import type { InvitationSection } from '@/lib/invitation/sections';

// The new link's text on the page (LinkElementTool), which takes focus once the add sheet closes.
export function linkLabelOf(elementId: string): HTMLElement | null {
    const labels = globalThis.document.querySelectorAll<HTMLElement>('[data-link-label]');
    return [...labels].find((label) => label.dataset.linkLabel === elementId) ?? null;
}

// The spacer and link button a "+" adds to the end of the section above it (KAN-336, KAN-337), in the feed editor.
// sectionId: that section, or null when the "+" has none above it.
export function useAddedElements(edit: SectionEdit, sections: readonly InvitationSection[], sectionId: string | null) {
    const kinds = useMemo(() => addedElementKinds(sections, sectionId), [sections, sectionId]);
    // A link added last, whose text the host types next.
    const focusAfterClose = useRef<string | null>(null);

    const add = useCallback(
        (kind: AddedElementKind) => {
            if (!sectionId || !kinds.includes(kind)) return;
            const element = newAddedElement(kind, crypto.randomUUID());
            edit(appendElement(sectionId, element));
            focusAfterClose.current = kind === 'link' ? element.id : null;
        },
        [edit, kinds, sectionId],
    );

    // For the sheet's finalFocus: the new link's text, else back to the "+".
    const finalFocus = useCallback(() => {
        const id = focusAfterClose.current;
        focusAfterClose.current = null;
        return (id && linkLabelOf(id)) || true;
    }, []);

    return { kinds, add, finalFocus };
}

export type AddedElements = ReturnType<typeof useAddedElements>;
