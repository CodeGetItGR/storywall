'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useInvitationSections } from '@/hooks/useInvitationSections';
import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { usePreviewSessionLabels } from '@/hooks/usePreviewSessionLabels';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { themeOnSampleEvent } from '@/lib/wizardThemePreview';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type WizardThemePreviewState =
    | { status: 'closed' }
    | { status: 'loading' }
    | { status: 'failed' }
    | { status: 'ready'; event: EventDetailResponseDto; layout: FeedLayoutView };

// One Save my date theme on the wizard's sample event (KAN-345); slug null: closed. The theme's public answer is the one
// the step's cards already load.
export function useWizardThemePreview(slug: string | null): { state: WizardThemePreviewState } {
    const sectionCopy = useSectionCopy();
    const { title, startAt, timezone, locationName, locationAddress, asksDate, asksVenue, selectedEventType, selectedPlan } = useCreateEventForm();
    const query = useQuery({
        queryKey: invitationThemeKeys.publicTheme(slug ?? ''),
        queryFn: () => fetchInvitationTheme(slug ?? ''),
        enabled: slug !== null,
    });
    const labels = usePreviewSessionLabels(selectedEventType);
    const offered = useInvitationSections(selectedEventType);
    const moduleKeys = selectedPlan?.moduleKeys;

    const state = useMemo((): WizardThemePreviewState => {
        if (slug === null) return { status: 'closed' };
        if (query.error) return { status: 'failed' };
        if (!query.data) return { status: 'loading' };
        try {
            // A plan that asks for no date or no place: the sample's stands in, as the draft gets none.
            const event = {
                eventType: selectedEventType,
                title,
                startAt: asksDate ? startAt : '',
                timezone: asksDate ? timezone : '',
                locationName: asksVenue ? locationName : '',
                locationAddress: asksVenue ? locationAddress : '',
                labels,
            };
            return { status: 'ready', ...themeOnSampleEvent(query.data, { moduleKeys: moduleKeys ?? [], sectionCopy, offered, event }) };
        } catch {
            return { status: 'failed' };
        }
    }, [
        slug,
        query.error,
        query.data,
        selectedEventType,
        moduleKeys,
        sectionCopy,
        offered,
        title,
        asksDate,
        asksVenue,
        startAt,
        timezone,
        locationName,
        locationAddress,
        labels,
    ]);

    return { state };
}
