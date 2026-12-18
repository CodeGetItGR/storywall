'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import { type ChangeEvent, type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { fetchFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useInvitationReadyTexts } from '@/hooks/useInvitationReadyTexts';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';
import { oneLinePrompt, withFeedPromptText } from '@/lib/feedSections';
import { isStaleRevision } from '@/lib/invitation/drafts';
import { type InvitationReadyText, photoPromptTexts, readyTextLanguage } from '@/lib/invitation/readyTexts';

const NO_TEXTS: InvitationReadyText[] = [];

// KAN-344: the host edits the photo prompt in place on the feed. The feed draws the prompt at several places
// (lib/feed/promptCards.ts): slot is the one being edited and draft its text, both null while none is. promptText: the
// prompt guests see, which the box starts from, so it starts empty while the host has hidden it (owner, 2026-12-18).
// The prompt is one line: Enter saves, Escape cancels, and line breaks become spaces. Save reads the latest saved
// layout, puts the prompt in it and saves; a save another tab made first is read and the prompt put in again, once. A
// failed save keeps the box open with the error. Editing turned off drops the box. pencil: a callback ref for every
// place's pencil, each marked with its slot (data-prompt-slot); the edited place's pencil takes focus back as the box
// closes.
export function useFeedPromptEdit(
    event: Pick<EventDetailResponseDto, 'id' | 'theme' | 'eventType' | 'modules' | 'createdAt'>,
    promptText: string,
    enabled: boolean,
) {
    const queryClient = useQueryClient();
    const save = useFeedLayoutSave(event.id);
    const start = useFeedStart(event);
    const locale = useLocale();
    const [slot, setSlot] = useState<string | null>(null);
    const [draft, setDraft] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const [saving, setSaving] = useState(false);
    const [listOpen, setListOpen] = useState(false);
    // Set synchronously: two taps in one tick both see saving false.
    const inFlight = useRef(false);
    // The slot whose pencil takes focus once it is back on the page. Only while editing is on, so it never fires later
    // on a pencil that mounts for another reason.
    const focusSlot = useRef<string | null>(null);
    const enabledNow = useRef(enabled);
    useEffect(() => {
        enabledNow.current = enabled;
        if (!enabled) focusSlot.current = null;
    }, [enabled]);

    // Editing turned off drops the box, so an old draft doesn't come back when it turns on again.
    const [wasEnabled, setWasEnabled] = useState(enabled);
    if (wasEnabled !== enabled) {
        setWasEnabled(enabled);
        if (!enabled) {
            setSlot(null);
            setDraft(null);
            setFailed(false);
            setListOpen(false);
        }
    }

    const editing = enabled && draft !== null;
    const presets = useInvitationReadyTexts(event.eventType, readyTextLanguage(locale), editing, 'PHOTO_PROMPT');
    // Only the texts the server marks as photo prompts, so the row stays away until the server knows them.
    const texts = useMemo(() => (presets.data ? photoPromptTexts(presets.data) : NO_TEXTS), [presets.data]);

    const pencil = useCallback((node: HTMLButtonElement | null) => {
        if (node === null || focusSlot.current === null || node.dataset.promptSlot !== focusSlot.current) return;
        focusSlot.current = null;
        node.focus();
    }, []);

    const close = useCallback(() => {
        focusSlot.current = enabledNow.current ? slot : null;
        setSlot(null);
        setDraft(null);
        setFailed(false);
        setListOpen(false);
    }, [slot]);
    const open = useCallback(
        (nextSlot: string) => {
            if (!enabled) return;
            setSlot(nextSlot);
            setDraft(oneLinePrompt(promptText));
            setFailed(false);
            setListOpen(false);
        },
        [enabled, promptText],
    );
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

    // The Ready-made texts row shows once there are prompts for the event type, or their list failed (as KAN-341). A
    // server from before KAN-344 answers with invitation texts, not a failure, so it never shows the row.
    const offersPresets = texts.length > 0 || presets.isError;

    return {
        slot: editing ? slot : null,
        draft: editing ? draft : null,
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
