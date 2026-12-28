'use client';

import { useTranslations } from 'next-intl';

import type { DesignVersionState as State } from '@/lib/adminDesigns';
import { cn } from '@/lib/utils';

const LOOK: Record<State, string> = {
    DRAFT: 'bg-status-neutral-wash text-status-neutral',
    LIVE: 'bg-status-good-wash text-status-good',
    EARLIER: 'bg-canvas text-ink-muted',
};

export function DesignVersionState({ state }: { state: State }) {
    const t = useTranslations('AdminPage.invitationThemes.designs.state');
    return <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap', LOOK[state])}>{t(state)}</span>;
}
