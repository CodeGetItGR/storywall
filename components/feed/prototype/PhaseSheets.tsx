'use client';

import { Wrench } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { AppLink } from '@/components/ui/AppLink';
import { Modal } from '@/components/ui/modal';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationSection } from '@/lib/invitation/sections';

import { PhaseSectionList } from './PhaseSectionList';
import type { PhaseAction } from './usePhaseActions';
import type { PhaseSheetLink } from './usePhaseNav';

type PhaseSectionsSheetProps = {
    open: boolean;
    onClose: () => void;
    sections: readonly InvitationSection[];
    eventType: EventTypeConvention;
    onSelect: (section: InvitationSection) => void;
    // With the bar in place of the tab bar: the tab bar's other items, under the sections.
    links?: readonly PhaseSheetLink[];
};

// KAN-320 prototype: ☰ opens every section in the host's order.
export function PhaseSectionsSheet({ open, onClose, sections, eventType, onSelect, links = [] }: PhaseSectionsSheetProps) {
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

                {/* The tab bar's other items */}
                {links.length > 0 && (
                    <ul className="mt-2 flex flex-col border-t border-border pt-2 font-sans">
                        {links.map((link) => (
                            <li key={link.key}>
                                <SheetLink link={link} />
                            </li>
                        ))}
                    </ul>
                )}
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

const LINK_ROW =
    'flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink focus-ring transition-colors hover:bg-surface-muted';

function SheetLink({ link }: { link: PhaseSheetLink }) {
    const content = (
        <>
            {link.icon ? (
                <Image src={link.icon} alt={link.label} width={26} height={26} className="size-6.5 shrink-0" unoptimized />
            ) : (
                <span className="flex size-6.5 shrink-0 items-center justify-center">
                    <Wrench className="size-5.5 text-ink-muted" aria-hidden="true" />
                </span>
            )}
            <span className="min-w-0 flex-1 truncate">{link.label}</span>
        </>
    );
    return link.href ? (
        <AppLink href={link.href} className={LINK_ROW}>
            {content}
        </AppLink>
    ) : (
        <button type="button" className={LINK_ROW}>
            {content}
        </button>
    );
}
