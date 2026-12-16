'use client';

import { useCallback, useMemo } from 'react';

import { useInvitationTypographyPresets } from '@/hooks/useInvitationTypographyPresets';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { applyHostTypographyPreset, hostTypographyPreset, typographyPreviewCopy } from '@/lib/invitation/hostTypography';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import { type InvitationFontDto, uploadedFontFaceCss } from '@/lib/invitation/uploadedFonts';

const NONE: TypographyPresetOption[] = [];

type HostTypographyOptions = {
    store: InvitationEditorStore;
    document: InvitationDocument;
    eventType: string;
    uploadedFonts?: InvitationFontDto[];
    // What each pairing is drawn on; the invitation's own title and date without it.
    preview?: { title: string | null; body: string | null };
    // Off: the pairings aren't read.
    enabled?: boolean;
};

// A host's font pairings in "Typography and settings" (KAN-338): the pairings offered for the draft's event type,
// the one the invitation uses, what each is previewed on, and the pick, one undo step.
export function useHostTypography({ store, document, eventType, uploadedFonts, preview: given, enabled = true }: HostTypographyOptions) {
    const query = useInvitationTypographyPresets(eventType, { enabled });
    const presets = query.data ?? NONE;
    const selected = hostTypographyPreset(document, presets);
    const preview = useMemo(() => given ?? typographyPreviewCopy(document), [given, document]);
    // The uploaded fonts the pairings name, so every option draws in its own fonts.
    const fontFaces = useMemo(() => uploadedFontFaceCss(uploadedFonts ?? [], presets), [presets, uploadedFonts]);

    const choose = useCallback((presetId: string) => store.getState().edit((draft) => applyHostTypographyPreset(draft, presetId)), [store]);

    return { presets, selected, selectedId: selected?.id ?? null, isLoading: query.isLoading, preview, fontFaces, choose };
}

export type HostTypography = ReturnType<typeof useHostTypography>;
