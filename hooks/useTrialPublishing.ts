'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { useTrialWizard } from '@/hooks/useTrialWizard';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { usedModules } from '@/lib/createEventTrial';
import { EMPTY_TRIAL_DETAILS } from '@/lib/invitationTrial/details';
import { isUnpaid, loadPublishedTrial } from '@/lib/invitationTrial/publishedTrial';
import type { TrialLost } from '@/lib/invitationTrial/workingCopy';
import { routes } from '@/lib/routes';
import type { CreateEventTrial, PublishedTrial } from '@/providers/createEvent/CreateEventTrialContext';

function useTrialTexts(): CreateEventTrial['texts'] {
    const t = useTranslations('InvitationTrial');
    const tErrors = useTranslations('ApiErrors');
    const tEditor = useTranslations('InvitationEditor');
    const tBundle = useTranslations('SiteInvitation.extras.bundle');
    return useMemo(
        () => ({
            publishFailed: t('publishFailed'),
            planChosen: tErrors('invitationTrialPlanChosen'),
            newer: tEditor('conflictTitle'),
            reception: tEditor('sectionSettings.places.reception'),
            noPlans: tEditor('noInvitationPlans'),
            notInPlan: (list, count) => t('notInPlan', { list, count }),
            saving: (amount) => tBundle('saving', { amount }),
            failed: tErrors('generic'),
            retry: tEditor('retry'),
        }),
        [t, tBundle, tEditor, tErrors],
    );
}

// The open design, for the create wizard. null while the wizard is closed.
export function useTrialPublishing(trial: VisitorTrial, onLost: (lost: TrialLost) => void) {
    const { id, owned, details, event, layout, flush, saveDetails, claim, saveError, revision, findEvent, reload } = trial;
    const { isOpen, close } = useTrialWizard(id);
    const texts = useTrialTexts();
    const [published, setPublished] = useState<PublishedTrial | null>(null);

    // Closed after Pay had made the event: its host goes on there.
    const eventId = published?.event.id ?? null;
    useEffect(() => {
        if (!isOpen && eventId) onLost({ eventId });
    }, [eventId, isOpen, onLost]);

    const used = useMemo(() => usedModules(layout.document), [layout.document]);
    const value = useMemo<CreateEventTrial | null>(
        () =>
            isOpen && id
                ? {
                      id,
                      eventType: event.eventType,
                      used,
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
        [claim, details, event.eventType, findEvent, flush, id, isOpen, owned, published, reload, revision, saveDetails, saveError, texts, used],
    );
    return { value, close };
}

const done = async () => true;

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
