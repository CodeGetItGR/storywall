'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import { useAddedElements } from '@/hooks/useAddedElements';
import { useDeleteSectionConfirm } from '@/hooks/useDeleteSectionConfirm';
import { useInvitationSections } from '@/hooks/useInvitationSections';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import {
    addableFeedSectionTypes,
    canDeleteFeedBlock,
    type FeedAddPlace,
    type HostBlockOptions,
    insertFeedSection,
    reorderFeedBlocks,
    setFeedBlockVisible,
} from '@/lib/feedEditing';
import { newFeedBlock } from '@/lib/feedLayout';
import { feedModuleSection, type TileModuleKey } from '@/lib/feedModuleBlocks';
import type { FeedThemeSwitchTarget } from '@/lib/feedThemes';
import { themedSection } from '@/lib/feedThemeSection';
import type { AddedElementKind } from '@/lib/invitation/addedElements';
import { type InvitationDocument, MAX_SECTIONS } from '@/lib/invitation/document';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { SectionEdit } from '@/lib/invitation/sectionActions';
import { sectionFrame } from '@/lib/invitation/sectionFrame';
import type { InvitationSection } from '@/lib/invitation/sections';
import { withPartnerNames } from '@/lib/invitationSetup/extras';

// The Add sheet that is open, and the place it adds at.
export type FeedAdding = { at: FeedAddPlace };

// What the tools on the feed's blocks do, and the Add section sheet. onAdded: a new block is on the page. theme: the one
// the invitation is on, whose look a new block takes.
export function useFeedBlockActions(
    store: InvitationEditorStore,
    document: InvitationDocument,
    event: Pick<EventDetailResponseDto, 'eventType' | 'modules' | 'title'>,
    options: HostBlockOptions,
    onAdded: (id: string) => void,
    theme: FeedThemeSwitchTarget | null = null,
) {
    const edit = useCallback<SectionEdit>((recipe) => store.getState().edit(recipe), [store]);
    const remove = useDeleteSectionConfirm(edit, document);
    const offered = useInvitationSections(event.eventType);
    const addable = useMemo(
        () => addableFeedSectionTypes(document, event.eventType, event.modules ?? [], offered),
        [document, event.eventType, event.modules, offered],
    );
    // At the section limit nothing more fits, so + is off. Otherwise the sheet opens even with
    // an empty list: the Premium tiles may still be there.
    const showAdd = document.sections.length < MAX_SECTIONS;
    const [adding, setAdding] = useState<FeedAdding | null>(null);
    // The block selected when the sheet was last opened, for the spacer and link button (KAN-336,
    // KAN-337). It stays after the sheet closes, so the sheet keeps its choices while it fades out.
    const [elementsAt, setElementsAt] = useState<string | null>(null);
    const elements = useAddedElements(edit, document.sections, elementsAt);
    const text = useSectionCopy();

    const find = useCallback((id: string) => document.sections.find((section) => section.id === id) ?? null, [document]);
    const toggleVisible = useCallback(
        (id: string) => {
            const section = find(id);
            if (section) edit(setFeedBlockVisible(id, !section.visible));
        },
        [edit, find],
    );
    const reorder = useCallback((activeId: string, overId: string) => edit(reorderFeedBlocks(activeId, overId, options)), [edit, options]);
    const { ask } = remove;
    const askDelete = useCallback(
        (id: string) => {
            const section = find(id);
            if (section && canDeleteFeedBlock(section, options)) ask(id);
        },
        [ask, find, options],
    );
    const openAdd = useCallback(
        (at: FeedAddPlace = null) => {
            if (!showAdd) return;
            setAdding({ at });
            setElementsAt(at?.after ?? null);
        },
        [showAdd],
    );
    const closeAdd = useCallback(() => setAdding(null), []);
    // The block added last, which takes focus once the sheet closes.
    const added = useRef<string | null>(null);
    // Puts a new block after the one selected when the sheet opened.
    const place = useCallback(
        (section: InvitationSection) => {
            edit(insertFeedSection(themedSection(section, store.getState().document, theme), adding?.at ?? null, options));
            setAdding(null);
            added.current = section.id;
            onAdded(section.id);
        },
        [adding, edit, onAdded, options, store, theme],
    );
    const add = useCallback(
        (type: NewSectionType) => place(withPartnerNames(createSection(type, event.eventType, undefined, text), event, text)),
        [event, place, text],
    );
    // A Premium tile that adds: RSVP's own block, or the module's block (lib/feedModuleBlocks), in the sheet's place.
    const addModule = useCallback(
        (module: TileModuleKey) => place(module === 'rsvp' ? newFeedBlock('feedRsvp') : feedModuleSection(module)),
        [place],
    );

    // A spacer or link button at the end of the selected block.
    const { add: addToBlock, finalFocus: elementFocus } = elements;
    const addElement = useCallback(
        (kind: AddedElementKind) => {
            if (adding) addToBlock(kind);
            setAdding(null);
        },
        [adding, addToBlock],
    );

    // For the sheet's finalFocus: the new block, a new link's text, else back to the +.
    const addFinalFocus = useCallback(() => {
        const id = added.current;
        added.current = null;
        return (id && sectionFrame(id)) || elementFocus();
    }, [elementFocus]);

    return {
        toggleVisible,
        reorder,
        askDelete,
        remove,
        addable,
        showAdd,
        adding,
        openAdd,
        closeAdd,
        add,
        addModule,
        elementKinds: elements.kinds,
        addElement,
        addFinalFocus,
    };
}

export type FeedBlockActions = ReturnType<typeof useFeedBlockActions>;
