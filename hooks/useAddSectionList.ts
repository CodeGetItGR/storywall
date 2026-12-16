'use client';

import { useCallback, useMemo, useState } from 'react';

import { useAddedElements } from '@/hooks/useAddedElements';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { type AddedElementKind, sectionAboveSlot } from '@/lib/invitation/addedElements';
import type { InvitationDocument } from '@/lib/invitation/document';
import { followFromTheStart, type InvitationEventData, type SampleSections } from '@/lib/invitation/eventLinks';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { canAddAt, insertSection, type SectionEdit, type SectionSlot } from '@/lib/invitation/sectionActions';
import { addableSectionTypes, type EditorMode } from '@/lib/invitation/sectionRules';

// A "+" on the canvas: which sections it offers and adding one where it sits; and the spacer and link button it adds
// to the end of the section above it (KAN-336, KAN-337).
export function useAddSectionList(
    edit: SectionEdit,
    document: InvitationDocument,
    eventType: string,
    mode: EditorMode,
    onAdded: (sectionId: string) => void,
    event: InvitationEventData | null = null,
    samples: SampleSections | null = null,
) {
    // Where the list adds. It stays after the list closes, so the list keeps its choices while it fades out.
    const [slot, setSlot] = useState<SectionSlot | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const text = useSectionCopy();
    const types = useMemo(() => addableSectionTypes(document, eventType, mode), [document, eventType, mode]);
    const above = useMemo(() => (slot ? sectionAboveSlot(document.sections, slot) : null), [document.sections, slot]);
    const elements = useAddedElements(edit, document.sections, above);
    // An undo can take away the section the "+" belonged to while the list is open: then the list closes.
    if (isOpen && slot && !canAddAt(document.sections, slot)) setIsOpen(false);

    const open = useCallback((next: SectionSlot) => {
        setSlot(next);
        setIsOpen(true);
    }, []);
    const close = useCallback(() => setIsOpen(false), []);
    const add = useCallback(
        (type: NewSectionType) => {
            setIsOpen(false);
            if (!isOpen || !slot || !canAddAt(document.sections, slot)) return;
            const section = createSection(type, eventType, undefined, text);
            // One edit: the section and, on a draft with an event, its link to it.
            edit((draft) => {
                insertSection(slot, section)(draft);
                if (event) followFromTheStart(section.id, event, samples)(draft);
            });
            onAdded(section.id);
        },
        [isOpen, slot, document, edit, eventType, onAdded, event, samples, text],
    );
    const { add: addToSection } = elements;
    const addElement = useCallback(
        (kind: AddedElementKind) => {
            setIsOpen(false);
            if (isOpen) addToSection(kind);
        },
        [addToSection, isOpen],
    );

    return { isOpen, types, open, close, add, elementKinds: elements.kinds, addElement, finalFocus: elements.finalFocus };
}
