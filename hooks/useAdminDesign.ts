import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminInvitationThemeKeys, useRefreshInvitationThemes } from '@/hooks/useAdminInvitationThemes';
import type { AdminDesignVersionDetailDto, AdminDesignVersionsDto } from '@/lib/adminDesigns';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

// An uploaded design's versions in the admin. The design itself is a theme: useAdminInvitationThemes.
// No 'use client': the design page's server prefetch reads adminDesignKeys.

export const adminDesignKeys = {
    versions: (id: string) => [...adminInvitationThemeKeys.all, 'versions', id] as const,
    version: (id: string, number: number) => [...adminInvitationThemeKeys.all, 'version', id, number] as const,
};

export function useAdminDesignVersions(id: string) {
    return useQuery({
        queryKey: adminDesignKeys.versions(id),
        queryFn: () => api.get<AdminDesignVersionsDto>(endpoints.admin.invitationThemes.versions(id)),
    });
}

// A saved version never changes, but the addresses of its pictures may expire.
export function useAdminDesignVersion(id: string, number: number | null) {
    return useQuery({
        queryKey: adminDesignKeys.version(id, number ?? 0),
        queryFn: () => api.get<AdminDesignVersionDetailDto>(endpoints.admin.invitationThemes.version(id, number ?? 0)),
        enabled: number !== null,
        staleTime: 10 * 60_000,
        gcTime: 0,
    });
}

// Every event on the design shows the version at once. Going back to an earlier one is the same call.
export function usePublishDesignVersion(id: string) {
    const queryClient = useQueryClient();
    const refresh = useRefreshInvitationThemes();
    return useMutation({
        mutationFn: ({ number, revision }: { number: number; revision: number }) =>
            api.post<AdminInvitationThemeDto>(endpoints.admin.invitationThemes.publish(id, number), { revision }),
        onSuccess: (saved) => {
            refresh(saved);
            void queryClient.invalidateQueries({ queryKey: adminDesignKeys.versions(id) });
        },
        // Published or saved somewhere else meanwhile: the next try starts from what is there now.
        onError: () => {
            void queryClient.invalidateQueries({ queryKey: adminInvitationThemeKeys.detail(id) });
            void queryClient.invalidateQueries({ queryKey: adminDesignKeys.versions(id) });
        },
    });
}
