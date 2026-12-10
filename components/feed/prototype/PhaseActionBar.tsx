'use client';

import { CalendarPlus, Menu } from 'lucide-react';
import Image from 'next/image';
import { useCallback } from 'react';

import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

import type { FeedPhase } from './phaseActions';
import { type PhaseAction, usePhaseActions } from './usePhaseActions';

type PhaseActionBarProps = {
    eventId: string;
    phase: FeedPhase;
    signedOut: boolean;
    // float: the phone's sticky bar. row: a plain row in the page (the desktop option under the phase card).
    // panel: stacked at the top of the right panel (the other desktop option), without ☰.
    look: 'float' | 'row' | 'panel';
    onOpenSections: () => void;
    // A signed-out guest tapped an action that needs an account.
    onGated: (action: PhaseAction) => void;
    // The phone bar in place of the tab bar: Home first, the account last (the tab bar's other items go to ☰).
    nav?: PhaseBarNav | null;
};

export type PhaseBarNav = {
    homeHref: string;
    homeLabel: string;
    accountLabel: string;
    initials: string;
    avatarUrl: string | null;
    onOpenAccount: () => void;
};

// KAN-320 prototype: ☰, the phase's main button and one icon button.
export function PhaseActionBar({ eventId, phase, signedOut, look, onOpenSections, onGated, nav = null }: PhaseActionBarProps) {
    const { main, second, menuLabel, sectionsLabel } = usePhaseActions(eventId, phase, signedOut);

    return (
        <div
            data-testid={`phase-bar-${look}`}
            className={cn('flex items-center font-sans', nav ? 'gap-1.5' : 'gap-2', {
                'rounded-full bg-white/95 p-1.5 shadow-[0_6px_24px_rgba(0,0,0,0.16)] backdrop-blur-sm': look === 'float',
                'px-4 py-2': look === 'row',
            })}
        >
            {/* Home */}
            {nav && (
                <AppLink
                    href={nav.homeHref}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full focus-ring transition-colors hover:bg-surface-muted"
                >
                    <Image src="/icons/home.svg" alt={nav.homeLabel} width={24} height={24} className="size-6" unoptimized />
                </AppLink>
            )}

            {/* Sections */}
            {look === 'float' && (
                <button
                    type="button"
                    onClick={onOpenSections}
                    aria-label={menuLabel}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink focus-ring transition-colors hover:bg-surface-muted"
                >
                    <Menu className="size-5" aria-hidden="true" />
                </button>
            )}
            {look === 'row' && (
                <button
                    type="button"
                    onClick={onOpenSections}
                    className="on-page flex h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink focus-ring transition-colors hover:bg-black/5"
                >
                    <Menu className="size-5" aria-hidden="true" />
                    {sectionsLabel}
                </button>
            )}

            {/* Main action */}
            <ActionLink
                action={main}
                onGated={onGated}
                className={cn(
                    'flex h-11 min-w-0 items-center justify-center rounded-full bg-(image:--logo) px-5 text-sm font-semibold text-white focus-ring',
                    // In the desktop row it fits its label; on the phone and in the panel it takes the room left.
                    look === 'row' ? 'ml-auto px-8' : 'flex-1',
                )}
            >
                <span className="truncate">{main.label}</span>
            </ActionLink>

            {/* Second action */}
            <ActionLink
                action={second}
                onGated={onGated}
                label={second.label}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-ink shadow-sm ring-1 ring-black/5 focus-ring"
            >
                {second.icon ? (
                    <Image src={second.icon} alt={second.label} width={24} height={24} className="size-6" unoptimized />
                ) : (
                    <CalendarPlus className="size-5" aria-hidden="true" />
                )}
            </ActionLink>

            {/* Account */}
            {nav && (
                <button
                    type="button"
                    onClick={nav.onOpenAccount}
                    aria-label={nav.accountLabel}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full focus-ring"
                >
                    <Avatar src={nav.avatarUrl} initials={nav.initials} size="md" alt={nav.accountLabel} />
                </button>
            )}
        </div>
    );
}

type ActionLinkProps = { action: PhaseAction; onGated: (action: PhaseAction) => void; label?: string; className: string; children: React.ReactNode };

// A link to the action's page, or a button: the join step when it needs an account, Add to calendar's sheet.
function ActionLink({ action, onGated, label, className, children }: ActionLinkProps) {
    const gate = useCallback(() => onGated(action), [action, onGated]);
    // An icon image already names the action; a line icon needs the label.
    const ariaLabel = label && !action.icon ? label : undefined;
    if (action.href && !action.gated) {
        return (
            <AppLink href={action.href} aria-label={ariaLabel} className={className}>
                {children}
            </AppLink>
        );
    }
    return (
        <button type="button" onClick={action.gated ? gate : undefined} aria-label={ariaLabel} className={className}>
            {children}
        </button>
    );
}
