'use client';

import { useMemo, useState } from 'react';

import type { PricedExtrasSource } from '@/hooks/usePricedExtras';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { trialGiftAccount } from '@/lib/invitationTrial/trialWriter';

// The hosts' edit mode on a visitor's invitation: every change goes to its one copy, which saves by itself.
export function useVisitorEditSource(
    { layout, details, plans, setExtras, editWriter, status, flush, reload, track }: VisitorTrial,
    openPlaces?: () => void,
): FeedEditSource {
    // Edit mode holds its own copy from here on.
    const [opened] = useState(layout);
    // Its picture links are renewed meanwhile.
    const { media } = layout;
    const giftAccount = useMemo(() => trialGiftAccount(details), [details]);

    const { extras } = details;
    const priced = useMemo<PricedExtrasSource>(() => ({ kind: 'trial', plans, extras, setExtras }), [extras, plans, setExtras]);

    return useMemo<FeedEditSource>(
        () => ({
            layout: { ...opened, media },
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
            priced,
            autosave: { status, retry: () => void flush() },
            track,
            openPlaces,
        }),
        [editWriter, flush, giftAccount, media, openPlaces, opened, priced, reload, status, track],
    );
}
