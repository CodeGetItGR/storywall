'use client';

import { useMemo } from 'react';

import type { FeedSectionBackground } from '@/components/feed/edit/FeedSectionBackgroundFields';
import { blockTextColor } from '@/lib/feedBlockEdits';
import { canHaveBackground, sectionColor } from '@/lib/feedSectionBackground';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

export type FeedSectionContent = {
    // The section's text colour now.
    textColor: string;
    themeColors: readonly string[];
    uploading: boolean;
    // The photo in the section didn't upload.
    failed: boolean;
    onPhoto: (file: File) => void;
    onTextColor: (color: string) => void;
    background: FeedSectionBackground;
};

type ContentEdits = {
    uploadingId: string | null;
    failedId: string | null;
    addPhoto: (sectionId: string, file: File) => Promise<boolean>;
    setTextColor: (sectionId: string, color: string) => void;
    setBackgroundColor: (sectionId: string, color: string | undefined) => void;
};

// The photo, text colour and background colour settings of the section whose settings are open; null for a block without them.
export function useFeedSectionContent(
    section: InvitationSection | null,
    ctx: RenderContext,
    themeColors: readonly string[],
    { uploadingId, failedId, addPhoto, setTextColor, setBackgroundColor }: ContentEdits,
): FeedSectionContent | null {
    return useMemo(() => {
        if (!section || !canHaveBackground(section)) return null;
        return {
            textColor: blockTextColor(section, ctx),
            themeColors,
            uploading: uploadingId === section.id,
            failed: failedId === section.id,
            onPhoto: (file) => void addPhoto(section.id, file),
            onTextColor: (color) => setTextColor(section.id, color),
            background: { color: sectionColor(section), onColor: (color) => setBackgroundColor(section.id, color) },
        };
    }, [addPhoto, ctx, failedId, section, setBackgroundColor, setTextColor, themeColors, uploadingId]);
}
