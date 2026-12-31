'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useFeedThemeTarget } from '@/hooks/useFeedThemeTarget';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { useTrialWizard } from '@/hooks/useTrialWizard';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { usedModules } from '@/lib/createEventTrial';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { pickedExtras } from '@/lib/invitationExtras';
import { dropToolBlocks, showExtra } from '@/lib/invitationSetup/extras';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { isUnpaid, loadPublishedTrial } from '@/lib/invitationTrial/publishedTrial';
import type { TrialExtra } from '@/lib/invitationTrial/types';
import type { TrialLost } from '@/lib/invitationTrial/workingCopy';
import { routes } from '@/lib/routes';
import type { CreateEventTrial, PublishedTrial } from '@/providers/createEvent/CreateEventTrialContext';

function useTrialTexts(): CreateEventTrial['texts'] {
    const t = useTranslations('InvitationTrial');
    const tErrors = useTranslations('ApiErrors');
    const tEditor = useTranslations('InvitationEditor');
    return useMemo(
        () => ({
            publishFailed: t('publishFailed'),
            planChosen: tErrors('invitationTrialPlanChosen'),
            newer: tEditor('conflictTitle'),
            reception: tEditor('sectionSettings.places.reception'),
            noPlans: tEditor('noInvitationPlans'),
            failed: tErrors('generic'),
            retry: tEditor('retry'),
        }),
        [t, tEditor, tErrors],
    );
}

// The open design, for the create wizard. null while the wizard is closed.
export function useTrialPublishing(trial: VisitorTrial, onLost: (lost: TrialLost) => void) {
    const { id, owned, details, event, layout, flush, saveDetails, claim, saveError, revision, findEvent, reload, setExtras, changeDocument } = trial;
    const { isOpen, close } = useTrialWizard(id);
    const texts = useTrialTexts();
    const sectionCopy = useSectionCopy();
    const theme = useFeedThemeTarget(isOpen ? layout.themeSlug : null);
    const [published, setPublished] = useState<PublishedTrial | null>(null);

    // Closed after Pay had made the event: its host goes on there.
    const eventId = published?.event.id ?? null;
    useEffect(() => {
        if (!isOpen && eventId) onLost({ eventId });
    }, [eventId, isOpen, onLost]);

    const used = useMemo(() => usedModules(layout.document), [layout.document]);
    const extras = useMemo(() => pickedExtras(layout.document, details.extras), [details.extras, layout.document]);
    // Sent at once: a reload must find what was ticked here.
    const keepExtras = useCallback(
        (next: TrialExtra[]) => {
            setExtras(next);
            void flush();
        },
        [flush, setExtras],
    );
    const showGuestBook = useCallback(
        (shown: boolean) => {
            const { eventType, modules } = event;
            if (extras.includes('wishbook') === shown || !isModuleAvailable(modules, 'wishbook')) return;
            changeDocument(shown ? showExtra('wishbook', { eventType, modules, copy: sectionCopy }, theme) : dropToolBlocks('wishbook'));
        },
        [changeDocument, event, extras, sectionCopy, theme],
    );
    const value = useMemo<CreateEventTrial | null>(
        () =>
            isOpen && id
                ? {
                      id,
                      eventType: event.eventType,
                      used,
                      extras,
                      setExtras: keepExtras,
                      showGuestBook,
                      details,
                      owned,
                      published,
                      onPublished: setPublished,
                      flush,
                      saveDetails,
                      claim,
                      error: saveError,
                      revision,
                      findEvent,
                      reload,
                      texts,
                  }
                : null,
        [
            claim,
            details,
            event.eventType,
            extras,
            findEvent,
            flush,
            id,
            isOpen,
            owned,
            published,
            reload,
            revision,
            saveDetails,
            saveError,
            keepExtras,
            showGuestBook,
            texts,
            used,
        ],
    );
    return { value, close };
}

const done = async () => true;
const nothing = () => {};

// A design that is an event already and isn't paid, for the same wizard after a reload or in another tab.
export function usePublishedTrial(id: string, eventId: string) {
    const router = useRouter();
    const { close } = useTrialWizard(id);
    const texts = useTrialTexts();
    const [published, setPublished] = useState<PublishedTrial | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (published || failed) return;
        let left = false;
        loadPublishedTrial(eventId).then(
            (found) => {
                if (left) return;
                if (isUnpaid(found)) setPublished(found);
                else router.replace(routes.events.feed(eventId, { view: 'invitation' }));
            },
            () => !left && setFailed(true),
        );
        return () => {
            left = true;
        };
    }, [eventId, failed, published, router]);

    const retry = useCallback(() => setFailed(false), []);
    const value = useMemo<CreateEventTrial | null>(
        () =>
            published && {
                id,
                eventType: published.event.eventType,
                used: [],
                extras: [],
                setExtras: nothing,
                showGuestBook: nothing,
                details: EMPTY_TRIAL_DETAILS,
                owned: true,
                published,
                onPublished: setPublished,
                flush: done,
                saveDetails: done,
                claim: done,
                error: () => null,
                revision: () => 0,
                findEvent: async () => eventId,
                reload: async () => {},
                texts,
            },
        [eventId, id, published, texts],
    );
    return { value, failed, retry, close };
}
