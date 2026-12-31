'use client';

import { useCallback, useMemo } from 'react';

import { useFeedPageTheme } from '@/hooks/useFeedPageTheme';
import { useFeedSectionName } from '@/hooks/useFeedSectionName';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useInvitationVisit } from '@/hooks/useInvitationVisit';
import { useMinuteClock } from '@/hooks/useMinuteClock';
import { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { defaultLookWash } from '@/lib/defaultLook';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { splitMembersOnly } from '@/lib/feedMembersOnly';
import type { FeedPageMode } from '@/lib/feedMode';
import { guestVoteSource } from '@/lib/guestVote';
import type { FeedModuleKey, SectionType } from '@/lib/invitation/sections';
import { placeLocks, publicFeedEvent, publicFeedLayout, publicJoinHref, publicModuleHref } from '@/lib/publicFeed';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

type PublicFeedViewInput = {
    token: string;
    feed: PublicFeedDto;
    resolution: QrLinkResolutionDto;
    inviteToken: string | null;
    // The demo's page (DemoInvitationPage): its locks and module blocks lead here, and replies are never sent.
    demoJoinHref?: string;
};

// Everything the signed-out page draws (KAN-246): the member feed's top from the public read, the locks of
// members-only sections where they stood, and where the locks and module blocks lead.
export function usePublicFeedView({ token, feed, resolution, inviteToken, demoJoinHref }: PublicFeedViewInput) {
    const event = useMemo(() => publicFeedEvent(feed, resolution, token), [feed, resolution, token]);
    // The stubs don't parse as sections: the layout draws without them and the locks take their places.
    const split = useMemo(() => splitMembersOnly(feed.layout?.document), [feed.layout]);
    const given = useMemo(() => {
        const layout = publicFeedLayout(feed);
        return layout ? { ...layout, document: split.document } : null;
    }, [feed, split.document]);
    const top = useFeedTop(event, undefined, given);
    // One page, no switch (spec "Signed out"): the invitation with Save my date, else today's one page.
    const mode: FeedPageMode = isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY) ? 'invitation' : 'single';
    useInvitationVisit(mode === 'invitation' && demoJoinHref === undefined ? { token } : null);
    const wash = mode === 'invitation' && top.defaultLook ? defaultLookWash(top.defaultLook) : null;
    const coverEvent = useFeedPageTheme(event, top.pageBackground, top.backdrop, wash);
    const rsvp = usePublicFeedRsvp({
        token,
        eventId: event.id,
        feed,
        now: useMinuteClock(),
        invitation: mode === 'invitation',
        isDemo: demoJoinHref !== undefined,
    });
    const { sectionName } = useFeedSectionName(event.eventType);

    // The join link's invite page signs a guest up or in and joins them. Null where nobody can join: an event sold as
    // an invitation alone.
    const joinHref = demoJoinHref ?? (inviteToken ? publicJoinHref(inviteToken) : null);
    const eventId = resolution.eventId ?? null;
    const moduleHref = useCallback(
        (module: FeedModuleKey) => demoJoinHref ?? (inviteToken ? publicModuleHref(inviteToken, eventId, module) : null),
        [demoJoinHref, eventId, inviteToken],
    );
    const guestVote = useMemo(
        () => guestVoteSource({ token, eventId: eventId ?? event.id, joinHref, isDemo: demoJoinHref !== undefined }),
        [token, eventId, event.id, joinHref, demoJoinHref],
    );

    const rawOrder = useMemo(() => {
        const sections = (feed.layout?.document as { sections?: unknown } | null | undefined)?.sections;
        return Array.isArray(sections) ? sections.map((section) => String((section as { id?: unknown })?.id ?? '')) : [];
    }, [feed.layout]);
    const locks = useMemo(
        () =>
            placeLocks(
                rawOrder,
                top.frame.middle.map((section) => section.id),
                split.locked,
            ),
        [rawOrder, top.frame.middle, split.locked],
    );
    const lockName = useCallback((type: SectionType) => (type === 'feedModule' ? '' : sectionName(type)), [sectionName]);

    return {
        event,
        realEventId: eventId,
        coverEvent,
        top,
        mode,
        rsvp,
        joinHref,
        moduleHref,
        locks,
        lockName,
        giftAccount: feed.giftAccount ?? null,
        guestVote,
    };
}
