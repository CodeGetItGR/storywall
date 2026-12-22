'use client';

import { useMemo } from 'react';

import { useFeedStarterPrompt } from '@/hooks/useFeedStarterPrompt';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { FeedStart } from '@/lib/feedLayout';
import { everySection, type StarterEvent, starterSections } from '@/lib/feedStarterSections';

// What the event's feed starts with while nothing is saved: its photo prompt and its starting sections. forEditing: edit
// mode, which opens on every section whatever guests see until its first Save.
export function useFeedStart(event: StarterEvent, { forEditing = false }: { forEditing?: boolean } = {}): FeedStart {
    const promptText = useFeedStarterPrompt(event.eventType);
    const text = useSectionCopy();
    const { eventType, modules, createdAt } = event;
    const sections = useMemo(
        () => (forEditing ? everySection : starterSections)({ eventType, modules, createdAt }, text),
        [forEditing, eventType, modules, createdAt, text],
    );
    return useMemo(() => ({ promptText, sections }), [promptText, sections]);
}
