'use client';

import { Check, House, Menu as MenuIcon, QrCode, Share2 } from 'lucide-react';
import Image from 'next/image';
import { Fragment, type ReactNode } from 'react';

import { BAR_RAISED, BAR_RAISED_SLOT, BAR_ROUND as ROUND, BAR_SPACER, BAR_WRAPPER, barNavClass } from '@/components/feed/phase/barStyles';
import { FeedSectionsSheet } from '@/components/feed/phase/FeedSectionsSheet';
import { GuestCodeSheet } from '@/components/liteHome/GuestCodeSheet';
import { AppLink } from '@/components/ui/AppLink';
import Avatar from '@/components/ui/avatar';
import type { FeedSheetLink } from '@/hooks/useFeedSheetLinks';
import { useLitePageBar } from '@/hooks/useLitePageBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { LiteBarSlot } from '@/lib/liteBar';
import { cn } from '@/lib/utils';

type LitePageBarProps = { event: EventDetailResponseDto; items: MobileTabBarItems; hidden: boolean };

const NO_SECTIONS = [] as const;
function noSection() {}

function Spacer() {
    return <span aria-hidden="true" className={BAR_SPACER} />;
}

// One ☰ row standing in for ☰ when it would be the only row.
function MenuRowButton({ row }: { row: FeedSheetLink }) {
    const Icon = row.icon;
    const icon =
        typeof Icon === 'string' ? (
            <Image src={Icon} alt={row.label} width={24} height={24} className="size-6" unoptimized />
        ) : (
            <Icon className="size-6" aria-hidden="true" />
        );
    if ('href' in row) {
        return (
            <AppLink href={row.href} aria-label={row.label} className={cn(ROUND, 'text-ink')}>
                {icon}
            </AppLink>
        );
    }
    return (
        <button type="button" onClick={row.onSelect} aria-label={row.label} className={cn(ROUND, 'text-ink')}>
            {icon}
        </button>
    );
}

type PageLink = { href: string; label: string; icon: string; active: boolean };

function PageButton({ link }: { link: PageLink }) {
    return (
        <AppLink href={link.href} aria-current={link.active ? 'page' : undefined} className={cn(ROUND, link.active && 'bg-surface-muted')}>
            <Image src={link.icon} alt={link.label} width={24} height={24} className="size-6" unoptimized />
        </AppLink>
    );
}

// The phone bar on a lite event's home, Home always in the centre: the StoryWall logo (the plan upgrade) · the guest QR
// code · Home · Share or the Bundle's other page · account. Without the logo, ☰ stands beside the account (lib/liteBar).
export function LitePageBar({ event, items, hidden }: LitePageBarProps) {
    const { layout, pageLink, menu, qrSettingsHref, upgradeHref, home, guestLink, guestCode, labels, account, sheet } = useLitePageBar(event, items);

    const slot = {
        // The plan upgrade
        upgrade: upgradeHref && (
            <AppLink href={upgradeHref} className={ROUND}>
                <Image src="/assets/Logo.svg" alt={labels.upgrade} width={30} height={32} className="h-6.5 w-auto" unoptimized />
            </AppLink>
        ),
        // Guest QR code, or its settings while the code is off
        qr:
            layout.qr === 'qr' ? (
                <button type="button" onClick={guestCode.openQr} aria-label={labels.qr} className={cn(ROUND, 'text-ink')}>
                    <QrCode className="size-6" aria-hidden="true" />
                </button>
            ) : layout.qr === 'qrSettings' ? (
                <AppLink href={qrSettingsHref} aria-label={labels.qr} className={cn(ROUND, 'text-ink')}>
                    <QrCode className="size-6" aria-hidden="true" />
                </AppLink>
            ) : null,
        // Home: the bar's big round centre button
        home: (
            <span className={BAR_RAISED_SLOT}>
                <AppLink href={home.href} aria-label={labels.home} aria-current={home.active ? 'page' : undefined} className={BAR_RAISED}>
                    <House className="size-6.5" strokeWidth={2.25} aria-hidden="true" />
                </AppLink>
            </span>
        ),
        // Share link, or the Bundle's other page
        other:
            layout.other === 'share' ? (
                <button type="button" onClick={guestCode.share} aria-label={labels.share} className={cn(ROUND, 'text-ink')}>
                    {guestCode.copied ? <Check className="size-6" aria-hidden="true" /> : <Share2 className="size-6" aria-hidden="true" />}
                </button>
            ) : (
                layout.other && <PageButton link={pageLink(layout.other)} />
            ),
        // The menu: ☰ for two or more rows, the row itself for one
        menu:
            menu === 'sheet' ? (
                <button type="button" onClick={sheet.openSheet} aria-label={labels.menu} className={cn(ROUND, 'text-ink')}>
                    <MenuIcon className="size-5" aria-hidden="true" />
                </button>
            ) : (
                menu && <MenuRowButton row={menu} />
            ),
        // Account
        account: (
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
        ),
    } satisfies Record<LiteBarSlot, ReactNode>;

    return (
        <>
            {/* Bar */}
            <div className={BAR_WRAPPER}>
                <nav aria-label={labels.bar} aria-hidden={hidden} data-testid="lite-page-bar" className={barNavClass(hidden)}>
                    {/* The five slots in order; an empty one keeps its width */}
                    {layout.slots.map((name) => (
                        <Fragment key={name}>{slot[name] || <Spacer />}</Fragment>
                    ))}
                </nav>
            </div>

            {/* ☰ sheet: no invitation sections on a lite event */}
            <FeedSectionsSheet
                open={sheet.open}
                onClose={sheet.closeSheet}
                title={labels.sheetTitle}
                sections={NO_SECTIONS}
                eventType={event.eventType}
                onSelect={noSection}
                links={sheet.actions}
                tools={sheet.tools}
                toolsLabel={sheet.toolsLabel}
            />

            {/* Guest code */}
            {guestLink && <GuestCodeSheet open={guestCode.qrOpen} eventId={event.id} guestLink={guestLink} onCloseAction={guestCode.closeQr} />}
        </>
    );
}
