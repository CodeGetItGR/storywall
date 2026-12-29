'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo } from 'react';

import { useExpectedFeedMode } from '@/hooks/useFeedMode';
import { useFeedNextStep } from '@/hooks/useFeedNextStep';
import { useFeedPhase } from '@/hooks/useFeedPhase';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useModuleReadable } from '@/hooks/useModuleReadable';
import { useRsvpPromptVisible } from '@/hooks/useRsvpPromptVisible';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isEventEnded } from '@/lib/eventLifecycle';
import type { FeedBar } from '@/lib/feedBar';
import type { InvitationSection } from '@/lib/invitation/sections';
import { routes } from '@/lib/routes';
import { useActiveMember, useIsHost } from '@/providers/EventProvider';

// KAN-320: the phone bar on an event's other pages (host pages, tools), where the feed page isn't there to publish it.
// The next step follows the feed's rules. ☰ is the one of the view the viewer is on: Social Feed's has no sections, and
// elsewhere a picked section opens the feed's Invitation at it.
export function useEventPageBar(event: EventDetailResponseDto) {
    const router = useRouter();
    const isHost = useIsHost();
    const member = useActiveMember();
    const rsvpReadable = useModuleReadable(event.id, 'rsvp');
    const rsvpPrompt = useRsvpPromptVisible({
        eventId: event.id,
        isHost,
        rsvpAvailable: rsvpReadable,
        rsvpId: member?.rsvpId ?? null,
        deadline: event.schedule.rsvpDeadline ?? null,
    });
    const rsvpPending = rsvpPrompt && !isEventEnded(event);
    const { phase } = useFeedPhase(event);
    const { main, calendar } = useFeedNextStep({ event, phase, isHost, rsvpPending });
    const { frame } = useFeedTop(event);
    const onSocialFeed = useExpectedFeedMode(event) === 'feed';

    const onSelectSection = useCallback(
        (section: InvitationSection) => router.push(routes.events.feed(event.id, { view: 'invitation', section: section.id })),
        [event.id, router],
    );

    const bar = useMemo(
        (): FeedBar => ({
            eventId: event.id,
            eventType: event.eventType,
            main,
            middle: { kind: 'compose' },
            sections: onSocialFeed ? [] : [...frame.middle, ...(frame.rsvp ? [frame.rsvp] : [])],
            showsPlaylist: true,
            onSelectSection,
            desktopSpan: null,
            modeSwitch: null,
        }),
        [event.eventType, event.id, frame.middle, frame.rsvp, main, onSelectSection, onSocialFeed],
    );

    return { bar, calendar };
}
