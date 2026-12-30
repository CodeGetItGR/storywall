'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedThemeSwitch } from '@/hooks/useFeedThemeSwitch';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { forgetPendingFeedTheme, readPendingFeedTheme } from '@/lib/pendingFeedTheme';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// A theme the wizard couldn't save before checkout (KAN-345): on the host's first feed visit it is tried again,
// quietly; only if that fails too does the feed say so, once. A layout this version can't read is left alone: the theme
// waits for a visit that can.
export function usePendingFeedTheme(event: EventDetailResponseDto, isHost: boolean) {
    const editorEnabled = useFeedEditorEnabled();
    // The same query the page's own layout reads, so no extra request.
    const layout = useFeedLayout(event, { enabled: isHost && editorEnabled });
    const { switchTo } = useFeedThemeSwitch(event, layout);
    const tried = useRef(false);
    // The theme the feed was on when the retry failed; null: it hasn't.
    const [failedOn, setFailedOn] = useState<{ themeSlug: string | null } | null>(null);
    // Another theme since then: there is nothing left to say.
    const showNotice = failedOn !== null && failedOn.themeSlug === layout.themeSlug;

    useEffect(() => {
        if (!isHost || !layout.isLoaded || layout.unreadable || tried.current) return;
        const slug = readPendingFeedTheme(event.id);
        if (!slug) return;
        tried.current = true;
        if (layout.themeSlug === slug) {
            forgetPendingFeedTheme(event.id);
            return;
        }
        const failed = () => setFailedOn({ themeSlug: layout.themeSlug });
        void switchTo(slug).then(
            (saved) => {
                if (saved) forgetPendingFeedTheme(event.id);
                else failed();
            },
            failed,
        );
    }, [isHost, layout.isLoaded, layout.themeSlug, layout.unreadable, event.id, switchTo]);

    const dismiss = useCallback(() => {
        forgetPendingFeedTheme(event.id);
        setFailedOn(null);
    }, [event.id]);

    return { showNotice, dismiss };
}
