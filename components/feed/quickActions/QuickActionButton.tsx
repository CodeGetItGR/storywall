import type { MouseEventHandler, ReactNode } from 'react';

import { AppLink } from '@/components/ui/AppLink';

const BUTTON_CLASS = 'relative flex size-11 items-center justify-center rounded-xl focus-ring -outline-offset-2 transition-opacity hover:opacity-70';

interface QuickActionButtonProps {
    icon: ReactNode;
    // The action's name: hover text and what screen readers say. Nothing on the page spells it out.
    label: string;
    // A link, or a button when null.
    href: string | null;
    onClick?: () => void;
    // A link's own click handler (e.g. to open something in place).
    onLinkClick?: MouseEventHandler<HTMLAnchorElement>;
}

// One of the feed's quick actions: the icon alone (owner, 2026-12-27).
export function QuickActionButton({ icon, label, href, onClick, onLinkClick }: QuickActionButtonProps) {
    if (href) {
        return (
            <AppLink href={href} onClick={onLinkClick} title={label} className={BUTTON_CLASS}>
                {icon}
                <span className="sr-only">{label}</span>
            </AppLink>
        );
    }

    return (
        <button type="button" onClick={onClick} title={label} className={BUTTON_CLASS}>
            {icon}
            <span className="sr-only" aria-live="polite">
                {label}
            </span>
        </button>
    );
}
