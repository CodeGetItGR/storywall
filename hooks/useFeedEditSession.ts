'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';

import { useSetEventTheme } from '@/hooks/useEventTheme';
import { useFeedEditThemes } from '@/hooks/useFeedEditThemes';
import { useFeedEventTextEdits } from '@/hooks/useFeedEventTextEdits';
import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedLayoutSave } from '@/hooks/useFeedLayoutSave';
import { useFeedStart } from '@/hooks/useFeedStart';
import { useInAppLeaveGuard } from '@/hooks/useInAppLeaveGuard';
import { useInvitationEditorStore } from '@/hooks/useInvitationEditorStore';
import { useOverlayHistory } from '@/hooks/useOverlayHistory';
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { feedLayoutKeys, readFeedLayout } from '@/lib/feedLayout';
import { withoutFramedPhotos } from '@/lib/feedThemeFrame';
import { isDraftPhotoLimit } from '@/lib/invitation/draftPhotos';
import { isStaleRevision, sameDocument } from '@/lib/invitation/drafts';
import { type InvitationEventData, resolveEventProgram, syncEventProgram } from '@/lib/invitation/eventLinks';
import { heldCard, type ThemeEdits } from '@/lib/themeEditorSave';

// One visit to edit mode: a copy of the saved layout to change, and a theme pick, stored only on Save.
// Leaving with changes (Cancel, phone Back, an in-app link, closing the tab) asks first. eventData: what the event
// tells its schedules (KAN-326); their rows are its sessions from the start, so opening changes nothing to save.
// titleLabel: the title's name for screen readers when the host types the event's title on the cover (KAN-279), held
// in the store with the layout so undo covers it; null when it isn't typed here.
// source: a Save my date theme's feed version instead of the event's layout (KAN-280); see FeedEditSource. With its
// content, the theme's own design, share image and card are edited too, in the same history and the same Save.
// A source that saves by itself gets every change as it is made: nothing waits for Save, and leaving asks only while it
// has something not saved.
export function useFeedEditSession(
    event: Pick<EventDetailResponseDto, 'id' | 'title' | 'eventType' | 'theme' | 'modules' | 'createdAt'>,
    onDone: () => void,
    eventData: InvitationEventData | null = null,
    titleLabel: string | null = null,
    source?: FeedEditSource,
) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const eventLayout = useFeedLayout(event, { enabled: !source, forEditing: true });
    const guestStart = useFeedStart(event);
    const layout = source?.layout ?? eventLayout;
    // What edit mode opened on. A refetch meanwhile changes neither what Save starts from nor what Cancel goes back to, only the picture links.
    // A saved framed photo section is left out (KAN-329): the next Save drops it.
    const [opened] = useState(() => {
        const document = withoutFramedPhotos(layout.document);
        return { ...layout, document: eventData ? resolveEventProgram(document, eventData) : document, content: source?.content };
    });
    // Nothing saved yet, and edit mode opened on more than guests see: Save sends it even with no other change, while
    // leaving doesn't ask, since the host changed nothing.
    const [unsent, setUnsent] = useState(
        () => !source && layout.revision === 0 && !sameDocument(readFeedLayout(null, event.theme, guestStart).document, layout.document),
    );
    // The layout the server holds as far as this visit knows: what it opened on, then each layout save that went through.
    const [base, setBase] = useState(() => ({
        revision: opened.revision,
        document: opened.document,
        themeSlug: opened.themeSlug ?? '',
        content: opened.content,
    }));
    const {
        store,
        document,
        themeSlug,
        theme: design,
        share,
        canUndo,
        canRedo,
        undo,
        redo,
    } = useInvitationEditorStore(opened.document, opened.themeSlug ?? '', opened.content?.design, opened.content?.share);
    const held = useStore(store, (state) => state.held);
    // The theme's own look as edited; undefined on an event's feed.
    const content = useMemo<ThemeEdits | undefined>(
        () => (opened.content && design && share ? { design, share, card: heldCard(held, opened.content.card) } : undefined),
        [design, held, opened.content, share],
    );
    const autosave = source?.autosave;
    const writer = source?.event;
    const titleAutosave = useMemo(
        // How it went is the source's to say.
        () => (autosave && writer ? { send: (title: string) => void writer.saveEvent({ title }).catch(() => undefined) } : undefined),
        [autosave, writer],
    );
    const eventText = useFeedEventTextEdits(event, titleLabel ?? '', store, titleAutosave);
    const typesTitle = titleLabel !== null;
    // A schedule added, or brought by another theme, while editing shows the sessions too; an icon stays with its session.
    useEffect(() => {
        if (eventData) store.getState().sync(syncEventProgram(eventData));
    }, [document, eventData, store]);
    // A second tap lands before isPending re-renders. Also tells Back, links and theme picks that a save is on its way.
    const inFlight = useRef(false);
    const themes = useFeedEditThemes(event, store, opened, layout.media, themeSlug, inFlight);
    const layoutDirty = !sameDocument(base.document, document) || themeSlug !== base.themeSlug;
    const contentDirty = content !== undefined && !sameDocument(base.content, content);
    const sent = useRef({ document: opened.document, themeSlug: opened.themeSlug ?? '' });
    useEffect(() => {
        if (!source?.autosave) return;
        if (themeSlug === sent.current.themeSlug && sameDocument(sent.current.document, document)) return;
        sent.current = { document, themeSlug };
        void source.save({ revision: opened.revision, themeSlug: themeSlug || null, document }).catch(() => undefined);
    }, [document, opened.revision, source, themeSlug]);
    const dirty = layoutDirty || contentDirty || themes.heldWall !== undefined || (typesTitle && eventText.dirty);
    // The stored lightness is the stored page picture's: with another picture the feed measures it itself.
    const samePicture = useMemo(
        () => !content || sameDocument(opened.theme.backgrounds.content, content.design.backgrounds.content),
        [content, opened.theme],
    );
    const { mutateAsync: saveLayout, isPending: savingLayout } = useFeedLayoutSave(event.id);
    const { mutateAsync: saveWallTheme, isPending: savingWall } = useSetEventTheme(event.id);

    // What a yes in the leave dialog does; null while the dialog is closed.
    const [onLeave, setOnLeave] = useState<(() => void) | null>(null);
    const [failed, setFailed] = useState(false);
    // The failed save had more photos than an unpaid event may use.
    const [photoLimit, setPhotoLimit] = useState(false);
    const [conflict, setConflict] = useState(false);
    const [reloading, setReloading] = useState(false);

    const asksToLeave = autosave ? autosave.status !== 'saved' : dirty;
    const leaveOr = useCallback(
        (then: () => void) => {
            if (asksToLeave) setOnLeave(() => then);
            else then();
        },
        [asksToLeave],
    );
    const cancel = useCallback(() => leaveOr(onDone), [leaveOr, onDone]);
    // Leaves edit mode for something else on the page (Social Feed), asking first like Cancel. Nothing while saving.
    const leaveFor = useCallback(
        (then: () => void) => {
            if (inFlight.current) return;
            leaveOr(() => {
                onDone();
                then();
            });
        },
        [leaveOr, onDone],
    );
    // While a save is on its way a link is held, without asking: it can neither drop the edits nor be lost behind a dialog.
    const leaveTo = useCallback((href: string) => leaveFor(() => router.push(href)), [leaveFor, router]);
    const leave = useCallback(() => {
        const then = onLeave;
        setOnLeave(null);
        then?.();
    }, [onLeave]);
    const stay = useCallback(() => setOnLeave(null), []);

    // Phone Back works like Cancel. While a dialog is open, Back belongs to the dialog. While saving, Back does
    // nothing: the layer it just closed is put straight back, so a failed save still has its edits on screen.
    const [reopenBack, setReopenBack] = useState(false);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the layer stays closed for one commit, so it registers again and pushes a fresh history entry.
        if (reopenBack) setReopenBack(false);
    }, [reopenBack]);
    const back = useCallback(() => {
        if (inFlight.current) setReopenBack(true);
        else cancel();
    }, [cancel]);
    const hasConflict = conflict || autosave?.status === 'conflict';
    // With no Cancel, Back is the browser's own, but for a save that failed.
    const catchesBack = !autosave || autosave.status === 'error';
    useOverlayHistory(catchesBack && onLeave === null && !hasConflict && !reopenBack, back);
    useInAppLeaveGuard(asksToLeave && onLeave === null && !hasConflict, leaveTo);
    useUnsavedChangesWarning(asksToLeave);

    // The layout first (with the held Save my date slug), then the event's typed title, then a held wall
    // preset. A layout that went through is not sent again: after a failed theme write, Save again writes only the theme.
    // Save is ignored while a picked theme is still loading, so the pick is not lost (the grid is also disabled then).
    const { heldWall, isSwitching } = themes;
    const { save: saveTitle } = eventText;
    const save = useCallback(async () => {
        if (inFlight.current || isSwitching()) return;
        if (!dirty && !unsent) {
            onDone();
            return;
        }
        inFlight.current = true;
        setFailed(false);
        try {
            const state = store.getState();
            if (layoutDirty || contentDirty || unsent) {
                const request = { revision: base.revision, themeSlug: state.themeSlug || null, document: state.document };
                const saved = await (!source ? saveLayout(request) : content ? source.save(request, content) : source.save(request));
                setBase({ revision: saved.revision, document: state.document, themeSlug: state.themeSlug, content });
                setUnsent(false);
            }
            if (typesTitle) await saveTitle();
            if (heldWall) await saveWallTheme(heldWall.presetId);
            onDone();
        } catch (error) {
            if (source ? source.isStale(error) : isStaleRevision(error)) setConflict(true);
            else {
                setPhotoLimit(isDraftPhotoLimit(error));
                setFailed(true);
            }
        } finally {
            inFlight.current = false;
        }
    }, [
        base.revision,
        content,
        contentDirty,
        dirty,
        heldWall,
        isSwitching,
        layoutDirty,
        onDone,
        saveLayout,
        saveTitle,
        saveWallTheme,
        source,
        store,
        typesTitle,
        unsent,
    ]);

    // Someone saved the layout elsewhere: fetch theirs and leave edit mode on it. The held theme goes with it.
    // A source brings in its stored copy itself, and edit mode stays open on that.
    const reload = useCallback(async () => {
        setReloading(true);
        if (source) {
            try {
                await source.reload();
            } finally {
                setReloading(false);
                setConflict(false);
            }
            return;
        }
        try {
            await queryClient.invalidateQueries({ queryKey: feedLayoutKeys.detail(event.id) });
        } finally {
            setReloading(false);
            setConflict(false);
            onDone();
        }
    }, [event.id, onDone, queryClient, source]);

    return {
        store,
        document,
        themeSlug,
        theme: design ?? themes.theme,
        content,
        media: themes.media,
        pageTone: samePicture ? themes.pageTone : null,
        // The theme as stored, and how light its backgrounds are: a held design may show others (useHeldSlotTones).
        storedLook: themes.look,
        heldWall,
        wallTheme: themes.wallTheme,
        switching: themes.switching,
        pickInvitation: themes.pickInvitation,
        pickWall: themes.pickWall,
        background: document.overrides.backgroundColor,
        eventText,
        canUndo,
        canRedo,
        undo,
        redo,
        dirty,
        saving: savingLayout || savingWall || (!autosave && Boolean(source?.saving)),
        failed,
        photoLimit,
        conflict: hasConflict,
        reloading,
        leaving: onLeave !== null,
        save,
        cancel,
        leaveFor,
        leaveTo,
        leave,
        stay,
        reload,
    };
}

export type FeedEditSession = ReturnType<typeof useFeedEditSession>;
