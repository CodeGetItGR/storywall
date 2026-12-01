'use client';

import { useTranslations } from 'next-intl';

import { MemberActionsSection } from '@/components/layout/right-context-panel/MemberActionsSection';
import { useRightContextPanel } from '@/hooks/useRightContextPanel';
import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationSection } from '@/lib/invitation/sections';

import { PhaseActionBar } from './PhaseActionBar';
import type { FeedPhase } from './phaseActions';
import { PhaseSectionList } from './PhaseSectionList';
import type { PhaseAction } from './usePhaseActions';

type PhaseSidePanelProps = {
    bar: { eventId: string; phase: FeedPhase; signedOut: boolean; onOpenSections: () => void; onGated: (action: PhaseAction) => void };
    sections: readonly InvitationSection[];
    eventType: EventTypeConvention;
    // The guest's tools under the sections, as the panel has them today (signed in only).
    tools: boolean;
    onSelectSection: (section: InvitationSection) => void;
};

// KAN-320 prototype, the second desktop option: no bar at 1280 px. The main and icon buttons sit at the top of the right
// panel, the sections under them, always open. Same surface as RightContextPanel.
export function PhaseSidePanel({ bar, sections, eventType, tools, onSelectSection }: PhaseSidePanelProps) {
    const t = useTranslations('LiteHome');
    const panel = useRightContextPanel();

    return (
        <aside className="on-page on-page-curtain sticky top-0 no-scrollbar hidden h-screen w-75 shrink-0 flex-col overflow-y-auto border-l border-border bg-event md:flex [.feed-backdrop_&]:bg-white/50 [.feed-backdrop_&]:[--ink-faint:var(--ink)] [.feed-backdrop_&]:[--ink-muted:var(--ink)]">
            <div className="flex flex-col gap-5 p-5">
                {/* Actions */}
                <PhaseActionBar {...bar} look="panel" />

                {/* Sections */}
                <div>
                    <p className="mb-1 font-sans text-sm font-semibold text-ink">{t('tabsLabel')}</p>
                    <div className="-mx-3">
                        <PhaseSectionList sections={sections} eventType={eventType} onSelect={onSelectSection} />
                    </div>
                </div>

                {/* Tools */}
                {tools && <MemberActionsSection items={panel.actionItems} />}
            </div>
        </aside>
    );
}
