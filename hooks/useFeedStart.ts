'use client';

import { useMemo } from 'react';

import { useFeedStarterPrompt } from '@/hooks/useFeedStarterPrompt';
import { useInvitationSections } from '@/hooks/useInvitationSections';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { RsvpModuleConfiguration } from '@/lib/api/types';
import type { FeedStart } from '@/lib/feedLayout';
import { everySection, isNewEvent, type StarterEvent, starterSections } from '@/lib/feedStarterSections';

// What the event's feed starts with while nothing is saved: its photo prompt, its starting sections and whether RSVP is
// hidden (the server marks the events that were live before their invitation brought it). forEditing: edit
// mode, which on an older event opens on every section whatever guests see until its first Save.
export function useFeedStart(event: StarterEvent, { forEditing = false }: { forEditing?: boolean } = {}): FeedStart {
    const promptText = useFeedStarterPrompt(event.eventType);
    const text = useSectionCopy();
    const offered = useInvitationSections(event.eventType);
    const { eventType, modules, createdAt } = event;
    const sections = useMemo(
        () => (forEditing && !isNewEvent(createdAt) ? everySection : starterSections)({ eventType, modules, createdAt, offered }, text),
        [forEditing, eventType, modules, createdAt, offered, text],
    );
    const rsvpConfiguration = modules?.find((module) => module.moduleKey === 'rsvp')?.configuration as RsvpModuleConfiguration | null | undefined;
    const rsvpHidden = rsvpConfiguration?.startsHidden === true;
    return useMemo(() => ({ promptText, sections, rsvpHidden }), [promptText, rsvpHidden, sections]);
}
