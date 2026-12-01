'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { Modal } from '@/components/ui/modal';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationSection } from '@/lib/invitation/sections';

import { PhaseSectionList } from './PhaseSectionList';
import type { PhaseAction } from './usePhaseActions';

type PhaseSectionsSheetProps = {
    open: boolean;
    onClose: () => void;
    sections: readonly InvitationSection[];
    eventType: EventTypeConvention;
    onSelect: (section: InvitationSection) => void;
};

// KAN-320 prototype: ☰ opens every section in the host's order.
export function PhaseSectionsSheet({ open, onClose, sections, eventType, onSelect }: PhaseSectionsSheetProps) {
    const t = useTranslations();
    const titleId = useId();

    return (
        <Modal open={open} onClose={onClose} variant="sheet" labelledBy={titleId} closeLabel={t('FeedPage.close')}>
            <div className="px-2 pt-1 pb-4">
                {/* Title */}
                <h2 id={titleId} className="px-3 pb-2 font-sans text-base font-semibold text-ink">
                    {t('LiteHome.tabsLabel')}
                </h2>

                {/* Sections */}
                <PhaseSectionList sections={sections} eventType={eventType} onSelect={onSelect} />
            </div>
        </Modal>
    );
}

// KAN-320 prototype: a signed-out guest tapped an action that needs an account. The lock names the action and leads to
// the join step.
export function PhaseJoinSheet({ action, onClose, joinHref }: { action: PhaseAction | null; onClose: () => void; joinHref: string }) {
    const t = useTranslations('FeedPage');

    return (
        <Modal open={action !== null} onClose={onClose} variant="sheet" ariaLabel={action?.label} closeLabel={t('close')}>
            <div className="pb-4">{action && <MembersOnlyLock title={action.label} joinHref={joinHref} />}</div>
        </Modal>
    );
}
