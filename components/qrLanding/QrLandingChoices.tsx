'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { QR_CHOICE_ROW_CLASS, QrChoiceBody } from '@/components/qrLanding/QrChoiceBody';
import { QrEventDetailsLine } from '@/components/qrLanding/QrEventDetailsLine';
import { QrJoinRow } from '@/components/qrLanding/QrJoinRow';
import { AppLink } from '@/components/ui/AppLink';
import {
    type QrEventDetails,
    qrJoinAccountHrefs,
    type QrLandingChoice,
    qrLandingChoiceHref,
    type QrLandingPlan,
    qrLandingRows,
} from '@/lib/qrLanding';

interface QrLandingChoicesProps {
    plan: QrLandingPlan;
    eventId: string | null;
    onChoose: (choice: QrLandingChoice) => void;
    // A signed-in visitor already has an account, so joining is a plain row for them.
    isSignedIn: boolean;
    // When and where the event is, under its name. Null while loading or when the event has neither.
    details: QrEventDetails | null;
    // Buttons in place of the join row's own (the demo).
    joinActions?: ReactNode;
    // A note under the details (the demo's).
    notice?: ReactNode;
}

const ICONS: Record<QrLandingChoice, string> = {
    join: '/icons/balloon.svg',
    open: '/icons/home.svg',
    invitation: '/icons/sections/invitation.svg',
    upload: '/icons/camera.svg',
    wish: '/icons/wishbook.svg',
    wishbook: '/icons/wishbook.svg',
};

const TAPPABLE_ROW_CLASS = `${QR_CHOICE_ROW_CLASS} transition-colors hover:bg-surface-muted/60`;

export function QrLandingChoices({ plan, eventId, onChoose, isSignedIn, details, joinActions, notice }: QrLandingChoicesProps) {
    const t = useTranslations('QrCodePage');
    const accountHrefs = isSignedIn ? null : qrJoinAccountHrefs(plan, eventId);

    const label = (choice: QrLandingChoice) => {
        if (choice === 'join') return t('choices.join');
        if (choice === 'open') return t('choices.open');
        if (choice === 'invitation') return t('choices.invitation');
        if (choice === 'upload') return t('guestCode.uploadButton');
        return t('guestCode.wishButton');
    };

    const line = (choice: QrLandingChoice) => {
        if (choice === 'join') return t('choices.joinLine');
        if (choice === 'open') return t('choices.eventHint');
        if (choice === 'upload') return t('choices.uploadLine');
        if (choice === 'wish') return t('choices.wishLine');
        return null;
    };

    const handleChoose = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>) => {
            onChoose(event.currentTarget.dataset.choice as QrLandingChoice);
        },
        [onChoose],
    );

    return (
        <div className="flex flex-col gap-6">
            {/* Details: pulled up to sit under the event's name in the page header. */}
            {details ? (
                <div className="-mt-4 -mb-2">
                    <QrEventDetailsLine details={details} />
                </div>
            ) : null}

            {/* Notice */}
            {notice}

            {/* Choices */}
            <div className="flex flex-col divide-y divide-border">
                {qrLandingRows(plan.choices).map((choice) => {
                    const row = { icon: ICONS[choice], title: label(choice), line: line(choice) };
                    const opensEvent = choice === 'join' || choice === 'open';

                    if ((opensEvent && joinActions) || (choice === 'join' && accountHrefs)) {
                        return <QrJoinRow key={choice} {...row} accountHrefs={accountHrefs} actions={joinActions} />;
                    }

                    const href = qrLandingChoiceHref(choice, plan, eventId);
                    return href ? (
                        <AppLink key={choice} href={href} className={TAPPABLE_ROW_CLASS}>
                            <QrChoiceBody {...row} hasArrow />
                        </AppLink>
                    ) : (
                        <button key={choice} type="button" data-choice={choice} onClick={handleChoose} className={TAPPABLE_ROW_CLASS}>
                            <QrChoiceBody {...row} hasArrow />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
