'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo } from 'react';

import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import { useAdminThemeSource } from '@/hooks/useAdminThemeEditorSource';
import { eventKeys } from '@/hooks/useEvent';
import {
    type AdminInvitationThemeAssetDto,
    type AdminInvitationThemeDto,
    adminThemePublicDto,
    isThemeRevisionStale,
} from '@/lib/adminInvitationThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { themeImageUploader } from '@/lib/invitation/editorUploads';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { routes } from '@/lib/routes';
import { readThemeFeed, THEME_FEED_EVENT_ID } from '@/lib/themeFeed';

// The feed editor's Add section samples read the theme's public answer, which a draft theme doesn't have: the admin's
// copy stands in for it, kept current with each save.
function useSeedPublicTheme(dto: AdminInvitationThemeDto | undefined) {
    const queryClient = useQueryClient();
    useEffect(() => {
        if (dto) queryClient.setQueryData(invitationThemeKeys.publicTheme(dto.slug), adminThemePublicDto(dto));
    }, [dto, queryClient]);
}

// A Save my date theme's feed version as feed edit mode reads and writes it (KAN-280): the theme's own revision, its own
// images. The theme and its sample event come from readThemeFeed.
export function useThemeFeedEditSource(themeId: string, options: { prefetched?: boolean } = {}) {
    const queryClient = useQueryClient();
    const router = useRouter();
    const loaded = useAdminThemeSource(themeId, readThemeFeed, options);
    useSeedPublicTheme(loaded.dto);
    // The event's own settings read the event by its id: the sample event stands in, so none of them asks the API for it.
    // Set before the editor mounts, while nothing watches that entry yet.
    if (loaded.theme && !queryClient.getQueryData(eventKeys.detail(THEME_FEED_EVENT_ID))) {
        queryClient.setQueryData(eventKeys.detail(THEME_FEED_EVENT_ID), loaded.theme.event);
    }

    const { mutateAsync, isPending } = useMutation({
        mutationFn: (request: FeedLayoutSaveRequestDto) =>
            api.put<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.feedDocument(themeId), {
                document: request.document,
                revision: request.revision,
            }),
        onSuccess: (saved) => {
            queryClient.setQueryData(adminInvitationThemeKeys.detail(themeId), saved);
            queryClient.setQueryData(invitationThemeKeys.publicTheme(saved.slug), adminThemePublicDto(saved));
            void queryClient.invalidateQueries({ queryKey: adminInvitationThemeKeys.all });
        },
    });
    const save = useCallback(async (request: FeedLayoutSaveRequestDto) => ({ revision: (await mutateAsync(request)).revision }), [mutateAsync]);
    const sendPhoto = useCallback(async (body: FormData) => {
        const saved = await api.postForm<AdminInvitationThemeAssetDto>(endpoints.admin.invitationThemes.assets(themeId), body);
        return { mediaId: saved.assetId, url: saved.url, width: saved.width, height: saved.height };
    }, [themeId]);
    const uploadImage = useMemo(() => themeImageUploader(themeId), [themeId]);

    const feed = loaded.theme;
    const source: FeedEditSource | null = useMemo(
        () => (feed ? { layout: feed.layout, save, isStale: isThemeRevisionStale, saving: isPending, reload: loaded.reload, uploadImage, sendPhoto } : null),
        [feed, save, isPending, loaded.reload, uploadImage, sendPhoto],
    );

    // Cancel, and Save once stored: back to the themes.
    const done = useCallback(() => router.push(routes.saveMyDateAdmin.themes), [router]);

    return { feed, source, isError: loaded.isError, loadId: loaded.loadId, retry: loaded.retry, done };
}
