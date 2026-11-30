'use client';

import { useMemo } from 'react';

import { useFeedStarterPrompt } from '@/hooks/useFeedStarterPrompt';
import type { FeedStart } from '@/lib/feedLayout';
import { type StarterEvent, starterSections } from '@/lib/feedStarterSections';

// What the event's feed starts with while nothing is saved: its photo prompt and its hidden starting sections.
export function useFeedStart(event: StarterEvent): FeedStart {
    const promptText = useFeedStarterPrompt(event.eventType);
    const { eventType, modules, createdAt } = event;
    const sections = useMemo(() => starterSections({ eventType, modules, createdAt }), [eventType, modules, createdAt]);
    return useMemo(() => ({ promptText, sections }), [promptText, sections]);
}
