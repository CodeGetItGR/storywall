'use client';

import { useCallback, useState } from 'react';

import { invitationThemeChoice } from '@/lib/feedThemes';

// The wizard's full-screen theme preview (KAN-345): which theme is open, and Pick theme. shownSlug keeps the last
// opened theme after close, so the closing modal keeps its title and invitation until it is gone.
export function useThemePreviewPick(select: (choice: string | null) => void) {
    const [previewSlug, setPreviewSlug] = useState<string | null>(null);
    const [shownSlug, setShownSlug] = useState<string | null>(null);

    const open = useCallback((slug: string) => {
        setPreviewSlug(slug);
        setShownSlug(slug);
    }, []);

    const close = useCallback(() => setPreviewSlug(null), []);

    const pick = useCallback(
        (slug: string) => {
            select(invitationThemeChoice(slug));
            setPreviewSlug(null);
        },
        [select],
    );

    return { previewSlug, shownSlug, open, close, pick };
}
