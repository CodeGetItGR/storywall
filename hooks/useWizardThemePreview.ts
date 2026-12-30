'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { getInitialSessionTitleKey } from '@/lib/createEventCatalog';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { defaultFeedLayout, type FeedLayoutView } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, starterSections } from '@/lib/feedStarterSections';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { readThemePreview } from '@/lib/invitation/themePreview';
import { WIZARD_PREVIEW_EVENT_ID, wizardPreviewEvent, wizardPreviewLayout } from '@/lib/wizardThemePreview';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export type WizardThemePreviewState =
    | { status: 'closed' }
    | { status: 'loading' }
    | { status: 'failed' }
    | { status: 'ready'; event: EventDetailResponseDto; layout: FeedLayoutView };

// One Save my date theme on the wizard's sample event (KAN-345); slug null: closed. The theme's public answer is the one
// the step's cards already load.
export function useWizardThemePreview(slug: string | null): { state: WizardThemePreviewState } {
    const t = useTranslations('CreateEventPage');
    const tHints = useTranslations('SectionStart.hints.program');
    const sectionCopy = useSectionCopy();
    const { title, startAt, timezone, locationName, locationAddress, asksDate, asksVenue, selectedEventType, selectedPlan } = useCreateEventForm();
    const query = useQuery({
        queryKey: invitationThemeKeys.publicTheme(slug ?? ''),
        queryFn: () => fetchInvitationTheme(slug ?? ''),
        enabled: slug !== null,
    });
    const sessionTitleKey = getInitialSessionTitleKey(selectedEventType);
    const ceremony = t.has(sessionTitleKey) ? t(sessionTitleKey) : '';
    const reception = tHints('reception');
    const moduleKeys = selectedPlan?.moduleKeys;

    const state = useMemo((): WizardThemePreviewState => {
        if (slug === null) return { status: 'closed' };
        if (query.error) return { status: 'failed' };
        if (!query.data) return { status: 'loading' };
        try {
            // Any moment from EVERY_SECTION_SINCE on gives the starter sections an event created now gets; a fixed one
            // keeps the layout the same on every render.
            const starter = planStarterEvent({ id: WIZARD_PREVIEW_EVENT_ID, eventType: selectedEventType, createdAt: EVERY_SECTION_SINCE }, moduleKeys ?? []);
            const start = defaultFeedLayout({ sections: starterSections(starter, sectionCopy) });
            // A plan that asks for no date or no place: the sample's stands in, as the draft gets none.
            const event = wizardPreviewEvent({
                eventType: selectedEventType,
                title,
                startAt: asksDate ? startAt : '',
                timezone: asksDate ? timezone : '',
                locationName: asksVenue ? locationName : '',
                locationAddress: asksVenue ? locationAddress : '',
                labels: { ceremony, reception },
                themeDocument: readThemePreview(query.data).document,
            });
            return { status: 'ready', event, layout: wizardPreviewLayout(query.data, start) };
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
        title,
        asksDate,
        asksVenue,
        startAt,
        timezone,
        locationName,
        locationAddress,
        ceremony,
        reception,
    ]);

    return { state };
}
