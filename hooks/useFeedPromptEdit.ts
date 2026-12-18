'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { type ChangeEvent, type KeyboardEvent, useCallback, useRef, useState } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';
import { oneLinePrompt, withFeedPromptText } from '@/lib/feedSections';
import { isStaleRevision } from '@/lib/invitation/drafts';
import { type InvitationReadyText, readyTextLanguage } from '@/lib/invitation/readyTexts';

const NO_TEXTS: InvitationReadyText[] = [];

// KAN-344: the host edits the photo prompt in place on the feed. draft is null while the post isn't being edited.
// savedText: the prompt as saved, hidden or not, which the box starts from. The prompt is one line: Enter saves, Escape
// cancels, and line breaks become spaces. Save reads the latest saved layout, puts the prompt in it and saves; a save
// another tab made first is read and the prompt put in again, once. A failed save keeps the box open with the error.
// pencil: a callback ref for the post's pencil, which takes focus back as the box closes.
export function useFeedPromptEdit(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'eventType' | 'modules' | 'createdAt'>,
    savedText: string,
    enabled: boolean,
) {
    const queryClient = useQueryClient();
    const save = useFeedLayoutSave(event.id);
    const start = useFeedStart(event);
    const locale = useLocale();
    const [draft, setDraft] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [listOpen, setListOpen] = useState(false);
    // Set synchronously: two taps in one tick both see saving false.
    const inFlight = useRef(false);
    // The pencil takes focus once it is back on the page.
    const focusPencil = useRef(false);

    const editing = enabled && draft !== null;
    const presets = useInvitationReadyTexts(event.eventType, readyTextLanguage(locale), editing, 'PHOTO_PROMPT');
    const texts = presets.data ?? NO_TEXTS;

    const pencil = useCallback((node: HTMLButtonElement | null) => {
        if (node === null || !focusPencil.current) return;
        focusPencil.current = false;
        node.focus();
    }, []);

    const close = useCallback(() => {
        focusPencil.current = true;
        setDraft(null);
        setFailed(false);
        setListOpen(false);
    }, []);
    const open = useCallback(() => {
        setDraft(oneLinePrompt(savedText));
        setFailed(false);
        setListOpen(false);
    }, [savedText]);
    const cancel = useCallback(() => {
        if (!inFlight.current) close();
    }, [close]);
    const change = useCallback((changeEvent: ChangeEvent<HTMLTextAreaElement>) => {
        setDraft(oneLinePrompt(changeEvent.currentTarget.value));
    }, []);
    const pick = useCallback((text: string) => {
        setDraft(oneLinePrompt(text));
        setListOpen(false);
    }, []);
    const toggleList = useCallback(() => setListOpen((current) => !current), []);
    const { refetch } = presets;
    const retry = useCallback(() => void refetch(), [refetch]);

    const latestLayout = useCallback(async () => {
        const dto = await queryClient.fetchQuery({ queryKey: feedLayoutKeys.detail(event.id), queryFn: () => fetchFeedLayout(event.id), staleTime: 0 });
        return readFeedLayout(dto, event.theme, start);
    }, [event.id, event.theme, queryClient, start]);

    const saveDraft = useCallback(async () => {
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
            close();
        } catch {
            setFailed(true);
        } finally {
            inFlight.current = false;
            setSaving(false);
        }
    }, [close, draft, latestLayout, save]);

    const submit = useCallback(
        async (submitEvent: React.SubmitEvent<HTMLFormElement>) => {
            submitEvent.preventDefault();
            await saveDraft();
        },
        [saveDraft],
    );

    // Enter saves rather than starting a new line; Escape cancels. Not while an input method is composing a character.
    const keyDown = useCallback(
        (keyEvent: KeyboardEvent<HTMLTextAreaElement>) => {
            if (keyEvent.nativeEvent.isComposing) return;
            if (keyEvent.key === 'Enter') {
                keyEvent.preventDefault();
                void saveDraft();
            } else if (keyEvent.key === 'Escape') {
                keyEvent.preventDefault();
                cancel();
            }
        },
        [cancel, saveDraft],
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
        keyDown,
        submit,
        pick,
        pencil,
        presets: offersPresets
            ? { listOpen, texts, loading: presets.isFetching && texts.length === 0, failed: presets.isError && texts.length === 0, toggleList, retry }
            : null,
    };
}

// The edit FeedPromptPost draws; the pencil's callback ref goes to it on its own (a ref inside the object would make the
// whole object a ref to React's compiler).
export type FeedPromptEdit = Omit<ReturnType<typeof useFeedPromptEdit>, 'pencil'>;
