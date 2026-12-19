'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedThemeSwitch } from '@/hooks/useFeedThemeSwitch';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { forgetPendingFeedTheme, readPendingFeedTheme } from '@/lib/pendingFeedTheme';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

// A theme the wizard couldn't save before checkout (KAN-345): on the host's first feed visit it is tried again,
// quietly; only if that fails too does the feed say so, once.
export function usePendingFeedTheme(event: EventDetailResponseDto, isHost: boolean) {
    const editorEnabled = useFeedEditorEnabled();
    // The same query the page's own layout reads, so no extra request.
    const layout = useFeedLayout(event, { enabled: isHost && editorEnabled });
    const { switchTo } = useFeedThemeSwitch(event, layout);
    const tried = useRef(false);
    const [showNotice, setShowNotice] = useState(false);

    useEffect(() => {
        if (!isHost || !layout.isLoaded || tried.current) return;
        const slug = readPendingFeedTheme(event.id);
        if (!slug) return;
        tried.current = true;
        if (layout.themeSlug === slug) {
            forgetPendingFeedTheme(event.id);
            return;
        }
        void switchTo(slug).then(
            (saved) => {
                if (saved) forgetPendingFeedTheme(event.id);
                else setShowNotice(true);
            },
            () => setShowNotice(true),
        );
    }, [isHost, layout.isLoaded, layout.themeSlug, event.id, switchTo]);

    const dismiss = useCallback(() => {
        forgetPendingFeedTheme(event.id);
        setShowNotice(false);
    }, [event.id]);

    return { showNotice, dismiss };
}
