'use client';

import { createContext, useContext } from 'react';

import type { SectionHinter } from '@/lib/invitation/sectionHints';
import type { TextRenderer } from '@/lib/invitation/textEditing';

// How the canvas draws each text while inline editing is on. The canvas hands it to the
// renderer, which stays free of the editor so guests' pages render on the server.
export const EditableTextContext = createContext<TextRenderer | undefined>(undefined);

export function useEditableTextRenderer(): TextRenderer | undefined {
    return useContext(EditableTextContext);
}

// The grey hints of empty fields while the host edits (KAN-294); none outside the editor.
export const EditableHintContext = createContext<SectionHinter | undefined>(undefined);

export function useEditableHinter(): SectionHinter | undefined {
    return useContext(EditableHintContext);
}
