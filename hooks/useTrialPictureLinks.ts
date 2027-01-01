'use client';

import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';

import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { usePictureLinkRenewal } from '@/hooks/usePictureLinkRenewal';
import { trialImageUrls } from '@/lib/invitationTrial/trialStart';
import type { TrialCopy } from '@/lib/invitationTrial/workingCopy';

// Renews the picture links of a visitor's open invitation. They go into its own copy, which signing in doesn't empty;
// nothing else in it changes.
export function useTrialPictureLinks(copy: TrialCopy) {
    const renewal = usePictureLinkRenewal();
    useQuery({
        queryKey: ['trial-picture-links', useId()],
        queryFn: async () => {
            const { id, content } = copy.store.getState();
            const urls = id ? trialImageUrls(await copy.load()) : (await fetchInvitationTheme(content.themeSlug)).assetUrls;
            copy.store.setState(({ imageUrls }) => ({ imageUrls: { ...imageUrls, ...urls } }));
            return true;
        },
        // The ones it opened with are fresh.
        initialData: true,
        initialDataUpdatedAt: () => Date.now(),
        staleTime: renewal.refetchInterval,
        ...renewal,
    });
}
