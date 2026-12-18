'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { type ChangeEvent, useCallback, useRef, useState } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';
import { withFeedPromptText } from '@/lib/feedSections';
import { isStaleRevision } from '@/lib/invitation/drafts';
import { type InvitationReadyText, readyTextLanguage } from '@/lib/invitation/readyTexts';
import { FEED_PROMPT_MAX_LENGTH } from '@/lib/invitation/sections';

const NO_TEXTS: InvitationReadyText[] = [];

// KAN-344: the host edits the photo prompt in place on the feed. draft is null while the post isn't being edited.
// Save reads the latest saved layout, puts the prompt in it and saves; a save another tab made first is read and the
// prompt put in again, once. A failed save keeps the box open with the error.
export function useFeedPromptEdit(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'eventType' | 'modules' | 'createdAt'>,
    savedText: string,
    enabled: boolean,
) {
    const queryClient = useQueryClient();
    const save = useFeedLayoutSave(event.id);
    const start = useFeedStart(event);
    const [draft, setDraft] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [listOpen, setListOpen] = useState(false);
    // Set synchronously: two taps in one tick both see saving false.
    const inFlight = useRef(false);

    const editing = enabled && draft !== null;
    const presets = useInvitationReadyTexts(event.eventType, readyTextLanguage(useLocale()), editing, 'PHOTO_PROMPT');
    const texts = presets.data ?? NO_TEXTS;

    const open = useCallback(() => {
        setDraft(savedText);
        setFailed(false);
        setListOpen(false);
    }, [savedText]);
    const cancel = useCallback(() => {
        setDraft(null);
        setFailed(false);
        setListOpen(false);
    }, []);
    const change = useCallback((changeEvent: ChangeEvent<HTMLTextAreaElement>) => {
        setDraft(changeEvent.currentTarget.value.slice(0, FEED_PROMPT_MAX_LENGTH));
    }, []);
    const pick = useCallback((text: string) => {
        setDraft(text.slice(0, FEED_PROMPT_MAX_LENGTH));
        setListOpen(false);
    }, []);
    const toggleList = useCallback(() => setListOpen((current) => !current), []);
    const { refetch } = presets;
    const retry = useCallback(() => void refetch(), [refetch]);

    const latestLayout = useCallback(async () => {
        const dto = await queryClient.fetchQuery({ queryKey: feedLayoutKeys.detail(event.id), queryFn: () => fetchFeedLayout(event.id), staleTime: 0 });
        return readFeedLayout(dto, event.theme, start);
    }, [event.id, event.theme, queryClient, start]);

    const submit = useCallback(
        async (submitEvent: React.SubmitEvent<HTMLFormElement>) => {
            submitEvent.preventDefault();
            if (draft === null || inFlight.current) return;
            inFlight.current = true;
            setSaving(true);
            setFailed(false);
            try {
                for (let attempt = 0; ; attempt++) {
                    const layout = await latestLayout();
                    try {
                        await save.mutateAsync({ revision: layout.revision, themeSlug: layout.themeSlug, document: withFeedPromptText(layout.document, draft) });
                        break;
                    } catch (error) {
                        if (attempt > 0 || !isStaleRevision(error)) throw error;
                    }
                }
                setDraft(null);
                setListOpen(false);
            } catch {
                setFailed(true);
            } finally {
                inFlight.current = false;
                setSaving(false);
            }
        },
        [draft, latestLayout, save],
    );

    // The Ready-made texts row shows once there are prompts for the event type, or their list failed (as KAN-341).
    const offersPresets = texts.length > 0 || presets.isError;

    return {
        draft: enabled ? draft : null,
        failed,
        saving,
        open,
        cancel,
        change,
        submit,
        pick,
        presets: offersPresets
            ? { listOpen, texts, loading: presets.isFetching && texts.length === 0, failed: presets.isError && texts.length === 0, toggleList, retry }
            : null,
    };
}

export type FeedPromptEdit = ReturnType<typeof useFeedPromptEdit>;
