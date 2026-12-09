'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import { adminInvitationThemeKeys } from '@/hooks/useAdminInvitationThemes';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { type EditableTheme, readEditableTheme } from '@/lib/invitation/themeEditing';

function themeQueryOptions(themeId: string) {
    return {
        queryKey: adminInvitationThemeKeys.detail(themeId),
        queryFn: () => api.get<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.byId(themeId)),
    };
}

function readOrInvalid<T>(dto: AdminInvitationThemeDto | undefined, read: (dto: AdminInvitationThemeDto) => T): T | 'invalid' | null {
    if (!dto) return null;
    try {
        return read(dto);
    } catch {
        return 'invalid';
    }
}

// The theme an admin opens in the editor. Like a host's draft (useInvitationDraft), it is
// read again on open, stays open once loaded, and reload() starts over from the stored copy.
export function useAdminThemeEditorSource(themeId: string, options: { prefetched?: boolean } = {}) {
    return useAdminThemeSource<EditableTheme>(themeId, readEditableTheme, options);
}

// The same for any read of the theme (the feed editor's, KAN-280). read throws when the theme isn't in its format;
// it should be a stable function.
export function useAdminThemeSource<T>(
    themeId: string,
    read: (dto: AdminInvitationThemeDto) => T,
    { prefetched = false }: { prefetched?: boolean } = {},
) {
    const queryClient = useQueryClient();
    const query = useQuery({ ...themeQueryOptions(themeId), refetchOnMount: prefetched ? true : 'always', staleTime: 0 });
    const editable = useMemo(() => readOrInvalid(query.data, read), [query.data, read]);
    const [isCurrent, setIsCurrent] = useState(prefetched);
    if (!isCurrent && query.isFetchedAfterMount && query.isSuccess) setIsCurrent(true);
    const [loadId, setLoadId] = useState(0);
    const [isReloading, setIsReloading] = useState(false);
    const { refetch } = query;

    const retry = useCallback(() => {
        void refetch();
    }, [refetch]);

    const reload = useCallback(async () => {
        setIsReloading(true);
        try {
            await queryClient.fetchQuery({ ...themeQueryOptions(themeId), staleTime: 0 });
            setLoadId((current) => current + 1);
        } catch {
            // The conflict stays open; the next try may get through.
        } finally {
            setIsReloading(false);
        }
    }, [queryClient, themeId]);

    return {
        theme: isCurrent && editable !== 'invalid' ? editable : null,
        // The stored theme as last fetched.
        dto: query.data,
        isError: (isCurrent && editable === 'invalid') || (!isCurrent && query.isError),
        loadId,
        isReloading,
        retry,
        reload,
    };
}
