'use client';

import { useMemo, useState } from 'react';

import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { trialGiftAccount } from '@/lib/invitationTrial/trialWriter';

// The hosts' edit mode on a visitor's invitation: every change goes to its one copy, which saves by itself.
export function useVisitorEditSource(
    { layout, details, editWriter, status, flush, reload, track }: VisitorTrial,
    openPlaces?: () => void,
): FeedEditSource {
    // Edit mode holds its own copy from here on.
    const [opened] = useState(layout);
    const giftAccount = useMemo(() => trialGiftAccount(details), [details]);

    return useMemo<FeedEditSource>(
        () => ({
            layout: opened,
            save: editWriter.saveLayout,
            // Saving goes on in the background: a conflict shows as the status.
            isStale: () => false,
            saving: false,
            reload,
            uploadImage: (file) => {
                const body = new FormData();
                body.append('file', file);
                return editWriter.sendPhoto(body);
            },
            sendPhoto: editWriter.sendPhoto,
            event: editWriter,
            giftAccount,
            autosave: { status, retry: () => void flush() },
            track,
            openPlaces,
        }),
        [editWriter, flush, giftAccount, openPlaces, opened, reload, status, track],
    );
}
