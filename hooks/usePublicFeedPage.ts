'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useMyEvents } from '@/hooks/useMyEvents';
import { usePublicFeed } from '@/hooks/usePublicFeed';
import { useQrLinkResolution } from '@/hooks/useQrLinks';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { getQrTerminalCopyKey, type QrTerminalCopyKey } from '@/lib/qrLinks';
import { routes } from '@/lib/routes';

export type PublicFeedPageState =
    | { kind: 'loading' }
    | { kind: 'closed'; copyKey: QrTerminalCopyKey }
    | { kind: 'ready'; feed: PublicFeedDto; resolution: QrLinkResolutionDto; inviteToken: string | null };

// The join link's signed-out feed (KAN-246): the link's lookup, then its public feed. A member goes to the event's
// feed; any other code than a join link goes back to its own page.
export function usePublicFeedPage(token: string): PublicFeedPageState {
    const router = useRouter();
    const resolutionQuery = useQrLinkResolution(token);
    const resolution = resolutionQuery.data;
    const isActive = resolution?.status === 'ACTIVE';
    const isJoinLink = isActive && resolution.targetType === 'EVENT_JOIN';
    const feedQuery = usePublicFeed(isJoinLink ? token : null);
    const eventId = isJoinLink ? (resolution.eventId ?? null) : null;

    const { isAuthenticated, isBootstrapping } = useAuth();
    const memberships = useMyEvents();
    const isMember = Boolean(eventId && memberships.data?.some((row) => row.eventId === eventId));
    const elsewhere = isMember && eventId ? routes.events.feed(eventId) : isActive && !isJoinLink ? routes.qrCode(token) : null;

    useEffect(() => {
        if (elsewhere) router.replace(elsewhere);
    }, [elsewhere, router]);

    if (resolutionQuery.isLoading || elsewhere || isBootstrapping || (isAuthenticated && memberships.isLoading)) return { kind: 'loading' };
    if (!isJoinLink || feedQuery.error) return { kind: 'closed', copyKey: getQrTerminalCopyKey(resolution, resolutionQuery.error ?? feedQuery.error) };
    if (!feedQuery.data) return { kind: 'loading' };
    return { kind: 'ready', feed: feedQuery.data, resolution, inviteToken: resolution.inviteToken ?? null };
}
