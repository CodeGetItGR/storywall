'use client';

import { useQuery } from '@tanstack/react-query';

import { usePresignedUrlRefreshMs } from '@/hooks/useAppConfig';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { PublicFeedDto } from '@/lib/api/types';
import { publicFeedKeys } from '@/lib/publicFeed';

// The join link's feed for a guest with no account (KAN-243): the invitation blocks, no posts or members.
export function usePublicFeed(token: string | null) {
    return useQuery({
        queryKey: publicFeedKeys.view(token ?? ''),
        queryFn: () => api.publicGet<PublicFeedDto>(endpoints.publicFeed.view(token!)),
        enabled: Boolean(token),
        retry: false,
        // Its image URLs are presigned.
        staleTime: usePresignedUrlRefreshMs(),
    });
}
