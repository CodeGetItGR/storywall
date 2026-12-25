'use client';

import { useCallback, useEffect, useState } from 'react';

import type { InvitationSetupDraft } from '@/hooks/useInvitationSetupDraft';
import { newSectionId } from '@/lib/invitation/newSection';
import { extraFormSection } from '@/lib/invitationSetup/extras';
import {
    dropEmptyItems,
    LIST_FIELDS,
    listItemFilled,
    listMax,
    openNewItem,
    removeItem,
    setItemField,
    setupItems,
    type SetupListItem,
    type SetupListType,
} from '@/lib/invitationSetup/sectionEdits';

export type SetupListRow = { id: string; values: readonly [string, string] };

// The ids of a row and of its first field: a new row gets the cursor in it, one opened again only the focus on the row, so
// the phone keyboard waits for a tap on a field.
export const setupItemRowId = (id: string) => `setup-row-${id}`;
export const setupItemFieldId = (id: string) => `setup-item-${id}`;

// Whether what the row holds can stay as it is; the browser says what can't, and goes to it.
const rowIsRight = (id: string | null) =>
    Array.from((id && window.document.getElementById(setupItemRowId(id))?.querySelectorAll('input')) || []).every((input) => input.reportValidity());

function rowOf(type: SetupListType, item: SetupListItem): SetupListRow {
    const [first, second] = LIST_FIELDS[type];
    const values = item as unknown as Record<string, string>;
    return { id: item.id, values: [values[first], values[second]] };
}

// A list of the setup wizard (the questions, the places to stay, the graduates): one row open at a time, the others folded. A list
// with nothing in it starts with an open row, which reaches the invitation once something is typed. Other empty rows (a
// new section starts with some) stay out of sight and are dropped when the form is saved.
export function useInvitationSetupList({ store, document }: InvitationSetupDraft, type: SetupListType) {
    const section = extraFormSection(document, type);
    const sectionId = section?.id ?? '';
    const items: readonly SetupListItem[] = setupItems(section);
    const [blank, setBlank] = useState(newSectionId);
    const [open, setOpen] = useState<string | null>(() => items.find((item) => !listItemFilled(type, item))?.id ?? (items.length > 0 ? null : blank));
    // The row or the field to focus, once it is drawn.
    const [focus, setFocus] = useState<{ id: string } | null>(null);
    useEffect(() => {
        if (focus) window.document.getElementById(focus.id)?.focus();
    }, [focus]);

    const shown = items.filter((item) => item.id === open || listItemFilled(type, item));
    const rows = shown.length > 0 ? shown.map((item) => rowOf(type, item)) : [{ id: blank, values: ['', ''] as const }];
    const openItem = items.find((item) => item.id === open);
    const openIsEmpty = open !== null && (!openItem || !listItemFilled(type, openItem));

    const show = useCallback((id: string, focusId: string) => {
        setOpen(id);
        setFocus({ id: focusId });
    }, []);

    // Puts a row the invitation doesn't hold yet in it, once something goes in the row.
    const ensure = useCallback(
        (id: string) => {
            const { sync, document: now } = store.getState();
            if (!setupItems(extraFormSection(now, type)).some((item) => item.id === id)) sync(openNewItem(sectionId, type, id));
        },
        [sectionId, store, type],
    );

    const change = useCallback(
        (id: string, field: 0 | 1, value: string) => {
            ensure(id);
            store.getState().sync(setItemField(sectionId, type, id, LIST_FIELDS[type][field], value));
        },
        [ensure, sectionId, store, type],
    );

    const unfold = useCallback(
        (id: string) => {
            if (!rowIsRight(open)) return;
            store.getState().sync(dropEmptyItems(sectionId, type, id));
            show(id, setupItemRowId(id));
        },
        [open, sectionId, show, store, type],
    );

    // While the open row is empty, that is the new one.
    const add = useCallback(() => {
        if (openIsEmpty && open) {
            setFocus({ id: setupItemFieldId(open) });
            return;
        }
        if (!rowIsRight(open)) return;
        const id = newSectionId();
        store.getState().sync(openNewItem(sectionId, type, id));
        show(id, setupItemFieldId(id));
    }, [open, openIsEmpty, sectionId, show, store, type]);

    const remove = useCallback(
        (id: string) => {
            store.getState().sync(removeItem(sectionId, type, id));
            const left = setupItems(extraFormSection(store.getState().document, type));
            if (left.some((item) => listItemFilled(type, item))) {
                setOpen(null);
                return;
            }
            const next = newSectionId();
            setBlank(next);
            show(next, setupItemRowId(next));
        },
        [sectionId, show, store, type],
    );

    return { rows, open, canAdd: openIsEmpty || items.length < listMax(type), canRemove: rows.length > 1, ensure, change, unfold, add, remove };
}
