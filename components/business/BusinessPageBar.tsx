'use client';

import { House } from 'lucide-react';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND, BAR_WRAPPER, barNavClass } from '@/components/feed/phase/barStyles';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import { type BusinessBarSection, useBusinessPageBar } from '@/hooks/useBusinessPageBar';

type BusinessPageBarProps = { homeHref: string; hidden: boolean };

// KAN-320: the business page's phone bar: Your events · Your services · a big round Home back to the open event's
// feed · Contact · the account. Each section icon scrolls to it.
export function BusinessPageBar({ homeHref, hidden }: BusinessPageBarProps) {
    const { labels, account, sections } = useBusinessPageBar();

    return (
        <div className={BAR_WRAPPER}>
            <nav aria-label={labels.bar} aria-hidden={hidden} data-testid="business-page-bar" className={barNavClass(hidden)}>
                {/* Events */}
                <SectionButton section={sections.events} />

                {/* Services */}
                <SectionButton section={sections.services} />

                {/* Home: the bar's big round middle button */}
                <span className={BAR_RAISED_SLOT}>
                    <AppLink href={homeHref} aria-label={labels.home} className={BAR_RAISED}>
                        <House className="size-6.5" strokeWidth={2.25} aria-hidden="true" />
                    </AppLink>
                </span>

                {/* Contact */}
                <SectionButton section={sections.contact} />

                {/* Account */}
                <button
                    type="button"
                    onClick={account.openAccount}
                    aria-label={labels.account}
                    aria-haspopup="dialog"
                    aria-expanded={account.open}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full focus-ring"
                >
                    <Avatar src={account.avatarUrl} initials={account.initials} size="md" alt={labels.account} />
                </button>
            </nav>
        </div>
    );
}

// A section's icon, or an empty spot while the page has no sections, so Home stays in the middle.
function SectionButton({ section }: { section: BusinessBarSection | null }) {
    if (!section) return <span aria-hidden="true" className="size-11 shrink-0" />;
    const Icon = section.icon;
    return (
        <button type="button" onClick={section.jump} aria-label={section.label} className={`${BAR_ROUND} text-ink`}>
            <Icon className="size-5.5" aria-hidden="true" />
        </button>
    );
}
