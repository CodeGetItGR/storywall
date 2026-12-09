'use client';

import { useMemo } from 'react';

import type { FeedSectionBackground } from '@/components/feed/edit/FeedSectionBackgroundFields';
import type { FeedFailedPhoto } from '@/hooks/useFeedSectionEdits';
import { blockTextColor } from '@/lib/feedBlockEdits';
import { canHaveBackground, sectionColor } from '@/lib/feedSectionBackground';
import type { PhotoProblem } from '@/lib/invitation/photoUpload';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

export type FeedSectionContent = {
    // The section's text colour now.
    textColor: string;
    themeColors: readonly string[];
    uploading: boolean;
    // Why the photo picked for the section isn't in it; null when nothing went wrong.
    problem: PhotoProblem | null;
    onPhoto: (file: File) => void;
    onTextColor: (color: string) => void;
    background: FeedSectionBackground;
};

type ContentEdits = {
    uploadingId: string | null;
    failed: FeedFailedPhoto | null;
    addPhoto: (sectionId: string, file: File) => Promise<boolean>;
    setTextColor: (sectionId: string, color: string) => void;
    setBackgroundColor: (sectionId: string, color: string | undefined) => void;
};

// The photo, text colour and background colour settings of the section whose settings are open; null for a block without them.
export function useFeedSectionContent(
    section: InvitationSection | null,
    ctx: RenderContext,
    themeColors: readonly string[],
    { uploadingId, failed, addPhoto, setTextColor, setBackgroundColor }: ContentEdits,
): FeedSectionContent | null {
    return useMemo(() => {
        if (!section || !canHaveBackground(section)) return null;
        return {
            textColor: blockTextColor(section, ctx),
            themeColors,
            uploading: uploadingId === section.id,
            problem: failed?.id === section.id ? failed.problem : null,
            onPhoto: (file) => void addPhoto(section.id, file),
            onTextColor: (color) => setTextColor(section.id, color),
            background: { color: sectionColor(section), onColor: (color) => setBackgroundColor(section.id, color) },
        };
    }, [addPhoto, ctx, failed, section, setBackgroundColor, setTextColor, themeColors, uploadingId]);
}
