'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import { useAdminThemeSource } from '@/hooks/useAdminThemeEditorSource';
import { eventKeys } from '@/hooks/useEvent';
import {
    type AdminInvitationThemeAssetDto,
    type AdminInvitationThemeDto,
    type AdminInvitationThemeRequestDto,
    adminThemePublicDto,
    isThemeRevisionStale,
} from '@/lib/adminInvitationThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { FeedEditSource } from '@/lib/feedEditSource';
import type { InvitationDocument } from '@/lib/invitation/document';
import { type ImageUploader, themeImageUploader } from '@/lib/invitation/editorUploads';
import { mediaIdsIn } from '@/lib/invitation/themeAssets';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { routes } from '@/lib/routes';
import { storedThemeEdits, themeEditorRequest, type ThemeEdits, unusedThemeFiles } from '@/lib/themeEditorSave';
import { readThemeFeed, THEME_FEED_EVENT_ID } from '@/lib/themeFeed';
import { themeFeedStart } from '@/lib/themeFeedSections';

// A theme without a feed version opens on every section of its event type, with samples.
const readFeed = (dto: AdminInvitationThemeDto) => readThemeFeed(dto, themeFeedStart(dto.eventType));

// The feed editor's Add section samples read the theme's public answer, which a draft theme doesn't have: the admin's
// copy stands in for it, there before the editor mounts and kept current with each read.
function useSeedPublicTheme(dto: AdminInvitationThemeDto | undefined) {
    const queryClient = useQueryClient();
    if (dto && !queryClient.getQueryData(invitationThemeKeys.publicTheme(dto.slug))) {
        queryClient.setQueryData(invitationThemeKeys.publicTheme(dto.slug), adminThemePublicDto(dto));
    }
    useEffect(() => {
        if (dto) queryClient.setQueryData(invitationThemeKeys.publicTheme(dto.slug), adminThemePublicDto(dto));
    }, [dto, queryClient]);
}

// The theme's images the panel can take out: a file leaves only once the saved theme names it nowhere. The backend
// keeps one that a published invitation still shows; that refusal, or any other, is left alone.
function deleteUnusedFiles(before: AdminInvitationThemeDto, saved: AdminInvitationThemeDto, uploads: Iterable<string>) {
    const candidates = new Set([...mediaIdsIn(before.design), ...uploads]);
    for (const id of [before.ogImageAssetId, before.cardThumbAssetId]) if (id) candidates.add(id);
    for (const assetId of unusedThemeFiles(candidates, saved)) {
        api.del(endpoints.admin.invitationThemes.asset(saved.id, assetId)).catch(() => undefined);
    }
}

// A Save my date theme as the one theme editor reads and writes it: its sections on the sample feed with the hosts'
// tools (KAN-280), its design, share image and card, all under the theme's one revision and in one request.
export function useThemeFeedEditSource(themeId: string, options: { prefetched?: boolean } = {}) {
    const queryClient = useQueryClient();
    const router = useRouter();
    const loaded = useAdminThemeSource(themeId, readFeed, options);
    const { dto } = loaded;
    useSeedPublicTheme(dto);
    // The event's own settings read the event by its id: the sample event stands in, so none of them asks the API for it.
    // Set before the editor mounts, while nothing watches that entry yet.
    if (loaded.theme && !queryClient.getQueryData(eventKeys.detail(THEME_FEED_EVENT_ID))) {
        queryClient.setQueryData(eventKeys.detail(THEME_FEED_EVENT_ID), loaded.theme.event);
    }
    // The images sent to the theme on this visit.
    const uploads = useRef(new Set<string>());

    const { mutateAsync, isPending } = useMutation({
        mutationFn: (request: AdminInvitationThemeRequestDto) =>
            api.put<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.byId(themeId), request),
        onSuccess: (saved) => {
            queryClient.setQueryData(adminInvitationThemeKeys.detail(themeId), saved);
            queryClient.setQueryData(invitationThemeKeys.publicTheme(saved.slug), adminThemePublicDto(saved));
            void queryClient.invalidateQueries({ queryKey: adminInvitationThemeKeys.all });
        },
    });
    const feed = loaded.theme;
    const stored = useMemo<ThemeEdits | null>(() => (feed && dto ? storedThemeEdits(dto, feed.layout.theme) : null), [dto, feed]);
    const save = useCallback(
        async (request: FeedLayoutSaveRequestDto, content?: ThemeEdits) => {
            const edits = content ?? stored;
            if (!dto || !edits) throw new Error('The theme is not loaded');
            const saved = await mutateAsync(themeEditorRequest(dto, edits, request.document as InvitationDocument, request.revision));
            deleteUnusedFiles(dto, saved, uploads.current);
            return { revision: saved.revision };
        },
        [dto, mutateAsync, stored],
    );
    const sendPhoto = useCallback(
        async (body: FormData) => {
            const saved = await api.postForm<AdminInvitationThemeAssetDto>(endpoints.admin.invitationThemes.assets(themeId), body);
            uploads.current.add(saved.assetId);
            return { mediaId: saved.assetId, url: saved.url, width: saved.width, height: saved.height };
        },
        [themeId],
    );
    const uploadImage = useMemo<ImageUploader>(() => {
        const upload = themeImageUploader(themeId);
        return async (file) => {
            const image = await upload(file);
            uploads.current.add(image.mediaId);
            return image;
        };
    }, [themeId]);

    const source: FeedEditSource | null = useMemo(
        () =>
            feed && stored
                ? {
                      layout: feed.layout,
                      content: stored,
                      save,
                      isStale: isThemeRevisionStale,
                      saving: isPending,
                      reload: loaded.reload,
                      uploadImage,
                      sendPhoto,
                  }
                : null,
        [feed, stored, save, isPending, loaded.reload, uploadImage, sendPhoto],
    );

    // Cancel, and Save once stored: back to the themes.
    const done = useCallback(() => router.push(routes.saveMyDateAdmin.themes), [router]);

    return { feed, source, dto, isError: loaded.isError, loadId: loaded.loadId, retry: loaded.retry, done };
}
