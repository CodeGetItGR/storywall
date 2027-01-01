'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import type { FeedCoverTools } from '@/components/feed/layout/FeedTopFrame';
import { setupCanvasTools, setupGraduateTool } from '@/components/feed/setup/setupCanvasTools';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useInvitationSetupNames } from '@/hooks/useInvitationSetupNames';
import type { InvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { useSectionHinter } from '@/hooks/useSectionHinter';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { coverFrame } from '@/lib/feedThemeFrame';
import { isRsvpClosed } from '@/lib/invitation/rsvpSessions';
import { draftEvent } from '@/lib/invitationSetup/eventValues';
import { namedPlaces, stageContent, stageDocument } from '@/lib/invitationSetup/stage';

// The setup wizard's live picture: the feed's own drawing of the event and the invitation as typed so far. A step's
// sections have grey hints where nothing is filled in yet; the whole invitation is what a guest would see.
export function useInvitationSetupPicture({ draft, step, part, current, preview, ready }: InvitationSetupWizard) {
    const { saved, store, document, values, cover, deadline, media, ticked, context, giftAccount } = draft;
    const { theme, pageTone, slotTones } = saved.layout;
    const receptionTitle = useTranslations('InvitationEditor.sectionSettings.places')('reception');
    const { place: placeTitle } = useInvitationSetupNames(context.eventType);
    const whole = preview || ready;
    const [openedAt] = useState(() => Date.now());

    const event = useMemo(() => {
        const shown = whole ? values : namedPlaces(values, placeTitle, receptionTitle);
        const drawn = draftEvent(saved.event, saved.sessions, shown, { reception: receptionTitle, deadline });
        // The picked photo from the host's own file; the event's details carry the rest of what a photo needs.
        const coverMedia = cover ? ({ ...saved.event.coverMedia, ...cover.media, mediaUrl: cover.url } as typeof drawn.coverMedia) : drawn.coverMedia;
        return { ...drawn, coverMedia };
    }, [cover, deadline, placeTitle, receptionTitle, saved.event, saved.sessions, values, whole]);

    const drawn = useMemo(
        () => (whole ? document : stageDocument(document, step, values.names, context)),
        [context, document, step, values.names, whole],
    );
    const view = useFeedTop(event, { document: drawn, theme, media, pageTone, slotTones, asGuest: true, typedGift: giftAccount });
    const hint = useSectionHinter(event.eventType);
    const content = useMemo(
        () => stageContent({ sections: view.sections, document, step, current, ticked, whole, context }),
        [context, current, document, step, ticked, view.sections, whole],
    );
    const page = useMemo(() => feedPageTheme(event.theme, view.pageBackground, view.backdrop), [event.theme, view.pageBackground, view.backdrop]);
    // The cover reads the page's theme, as the feed's does.
    const coverEvent = useMemo(() => ({ ...event, theme: page.theme }), [event, page.theme]);
    const { edit } = store.getState();
    const shownView = useMemo(
        () =>
            content.kind === 'whole'
                ? view
                : {
                      ...view,
                      // A section's own photos move and zoom in the picture. The cover has its own tools (coverTools).
                      ctx: { ...view.ctx, hint, canvasTools: content.kind === 'sections' ? setupCanvasTools(edit) : undefined },
                      // The cover alone: the same frame with nothing under it.
                      frame: { ...view.frame, middle: [] },
                  },
        [content.kind, edit, hint, view],
    );

    // The photo step's own tools: the photo moves and zooms in the theme's frame, once it has the id its place is kept for.
    const isPhotoKnown = cover ? cover.media !== null : Boolean(event.coverMedia?.mediaUrl);
    const movesPhoto = step === 'photo' && content.kind === 'cover' && isPhotoKnown && coverFrame(view.frame.cover, view.ctx) !== null;
    const coverId = view.frame.cover?.id;
    const coverTools = useMemo<FeedCoverTools | undefined>(() => {
        if (movesPhoto) return { frame: { edit, fingerMoves: true } };
        // A graduation's graduates take the cover photo's place.
        return step === 'graduates' && !whole && coverId ? { graduatePhotoTool: setupGraduateTool(edit, coverId) } : undefined;
    }, [coverId, edit, movesPhoto, step, whole]);

    return {
        event,
        coverEvent,
        view: shownView,
        page,
        content,
        coverTools,
        part,
        giftAccount,
        rsvpClosed: isRsvpClosed(event.schedule.rsvpDeadline, openedAt),
    };
}

export type InvitationSetupPicture = ReturnType<typeof useInvitationSetupPicture>;
