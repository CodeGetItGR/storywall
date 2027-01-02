'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';

import { EventLoadError } from '@/components/event/EventLoadError';
import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useEventFeedStream } from '@/hooks/useEventFeedStream';
import { useEventPageLoad } from '@/hooks/useEventPageLoad';
import { useInfiniteScrollSentinel } from '@/hooks/useInfiniteScrollSentinel';
import { useModuleReadable } from '@/hooks/useModuleReadable';
import { useEventPosts } from '@/hooks/usePosts';
import { setMemberRsvpIdInCaches, useRsvp } from '@/hooks/useRsvps';
import { ApiError } from '@/lib/api/client';
import { EVENT_MODULE_KEYS, type ModuleKeyConvention } from '@/lib/api/types';
import { draftSetupEvent } from '@/lib/draftInvitation';
import { feedPostCount, uniqueById } from '@/lib/postQueries';
import { useActiveMember, useEventContextLoading, useIsHost } from '@/providers/EventProvider';

import { FeedPageContent } from './FeedPageContent';
import { FeedPageProvider } from './FeedPageContext';

export function FeedPageBoundary({ eventId }: { eventId: string }) {
    const t = useTranslations('FeedPage');
    const router = useRouter();
    const queryClient = useQueryClient();
    const activeMember = useActiveMember();
    const isHost = useIsHost();
    const isRoleLoading = useEventContextLoading();
    const currentMemberRsvpId = activeMember?.rsvpId ?? null;
    const { data: appConfig } = useAppConfig();

    const { event: loadedEvent, error, status, retry } = useEventPageLoad(eventId);
    // Before the event is paid, the page is its host's invitation: what it is made of counts as available, here only.
    const event = useMemo(() => loadedEvent && draftSetupEvent(loadedEvent), [loadedEvent]);
    const postsReadable = useModuleReadable(eventId, 'posts');
    const rsvpReadable = useModuleReadable(eventId, 'rsvp');
    useEventFeedStream(postsReadable ? eventId : null);
    const { data: postPages, fetchNextPage, hasNextPage, isFetching: isFetchingPosts, isFetchingNextPage } = useEventPosts(eventId);
    const posts = useMemo(() => uniqueById(postPages?.pages.flatMap((page) => page.content) ?? []), [postPages?.pages]);
    // Waits out a feed refresh instead of cancelling it, and checks again once it lands.
    const loadMoreRef = useInfiniteScrollSentinel(hasNextPage, fetchNextPage, posts.length, isFetchingPosts);

    const { error: submittedRsvpError } = useRsvp(rsvpReadable ? currentMemberRsvpId : null);
    const isStaleRsvp = submittedRsvpError instanceof ApiError && submittedRsvpError.status === 404;

    useEffect(() => {
        if (!currentMemberRsvpId || !isStaleRsvp) {
            return;
        }

        if (activeMember) {
            setMemberRsvpIdInCaches(queryClient, activeMember.id, null, eventId);
        }
        router.refresh();
    }, [activeMember, currentMemberRsvpId, eventId, isStaleRsvp, queryClient, router]);

    const moduleFlags = useMemo<Record<ModuleKeyConvention, boolean>>(() => {
        const registryKeys = new Set(
            appConfig?.modules.filter((module_) => module_.isEnabled).map((module_) => module_.moduleKey) ?? EVENT_MODULE_KEYS,
        );
        const defaults = Object.fromEntries(EVENT_MODULE_KEYS.map((key) => [key, false])) as Record<ModuleKeyConvention, boolean>;

        if (!event) {
            return defaults;
        }

        return {
            ...defaults,
            ...Object.fromEntries(
                event.modules.filter(({ moduleKey }) => registryKeys.has(moduleKey)).map(({ moduleKey, isAvailable }) => [moduleKey, isAvailable]),
            ),
        } as Record<ModuleKeyConvention, boolean>;
    }, [appConfig?.modules, event]);

    if (status === 'loading') return <FeedPageSkeleton />;
    if (status === 'failed') return <EventLoadError error={error} onRetryAction={retry} />;
    if (!event || status === 'missing') return null;

    return (
        <FeedPageProvider
            value={{
                event,
                eventId,
                hasNextPage,
                isFetchingNextPage,
                isHost,
                isRoleLoading,
                loadMoreRef,
                loadingMoreLabel: t('loadingMore'),
                moduleFlags,
                postCount: feedPostCount(postPages?.pages, posts.length, hasNextPage),
                posts,
                currentMemberRsvpId,
            }}
        >
            <FeedPageContent />
        </FeedPageProvider>
    );
}
