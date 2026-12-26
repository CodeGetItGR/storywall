'use client';

import { useCallback } from 'react';

import { type SectionOf, type SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { useSettingsItem } from '@/hooks/useSettingsItem';
import { programLock } from '@/lib/invitation/eventLinks';
import { newSectionId } from '@/lib/invitation/newSection';
import {
    addProgramItem,
    deleteProgramItem,
    MAX_PROGRAM_ITEMS,
    moveProgramItem,
    type ProgramItemPatch,
    updateProgramItem,
} from '@/lib/invitation/sectionSettingsEdits';

export type ProgramSection = SectionOf<'program'> | SectionOf<'programIcons'>;

// The program's moments: rows, one open at a time. A host's rows are always the event's sessions (KAN-84, KAN-326):
// the host changes them on the schedule and only their icons here. The admin adds a theme's sample rows at the end and
// drags them to another place.
export function useProgramItemsSettings({ section, edit, mode, eventFieldLinks }: SettingsScope<ProgramSection>) {
    const items = section.data.items as ProgramSection['data']['items'];
    const selected = useSettingsItem(items);
    const { open, close } = selected;
    const lock = programLock(section, mode);

    const add = useCallback(() => {
        if (lock) return;
        const itemId = newSectionId();
        edit(addProgramItem(section.id, itemId));
        open(itemId);
    }, [edit, lock, open, section.id]);

    const update = useCallback(
        (itemId: string, patch: ProgramItemPatch) =>
            edit(updateProgramItem(section.id, itemId, patch), `item:${itemId}:${Object.keys(patch).join(',')}`),
        [edit, section.id],
    );

    const remove = useCallback(
        (itemId: string) => {
            if (lock) return;
            edit(deleteProgramItem(section.id, itemId));
            close();
        },
        [close, edit, lock, section.id],
    );

    const reorder = useCallback((itemId: string, overId: string) => edit(moveProgramItem(section.id, itemId, overId)), [edit, section.id]);

    return {
        items,
        lock,
        lockHref: lock ? eventFieldLinks?.[lock] : undefined,
        canAdd: items.length < MAX_PROGRAM_ITEMS,
        add,
        update,
        // The event's sessions keep the schedule's order, so locked rows don't move.
        reorder: lock ? null : reorder,
        remove,
        item: selected.item,
        open,
        close,
        hasIcons: section.type === 'programIcons',
    };
}
