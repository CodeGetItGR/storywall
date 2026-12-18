import type { LiteModulePage } from '@/lib/eventCapabilities';

// The phone bar on a lite event's home (Wishbook, QR or the Bundle). Lite events have no posts or invitation, so the
// full event's bar has nothing to put in its middle or next-step slots; this one carries the host's guest code instead.
// Slots, left to right: account · Home or a page · the QR code (always the centre) · the other page or Share · the
// StoryWall logo (the plan upgrade) or ☰.

export type LiteSheetAction = 'download' | 'share';

type LiteBarInput = {
    pages: readonly LiteModulePage[];
    isHost: boolean;
    guestCodeActive: boolean;
    canDownload: boolean;
    canUpgrade: boolean;
};

export type LiteBarLayout = {
    // Left of the centre: Home on a one-page plan, the Bundle's first page.
    left: LiteModulePage | 'home';
    // The big round centre button: the guest QR code, or the QR settings while the code is off.
    middle: 'qr' | 'qrSettings' | null;
    // Right of the centre: the Bundle's second page, or Share link on a one-page plan.
    right: LiteModulePage | 'share' | null;
    // Far right: the StoryWall logo, which opens the plan upgrade, for a host who can buy it; otherwise ☰.
    end: 'upgrade' | 'menu';
    // ☰'s actions above the Event menu, in order. With the logo in ☰'s place they sit under the banner instead.
    sheetActions: LiteSheetAction[];
};

export function liteBarLayout({ pages, isHost, guestCodeActive, canDownload, canUpgrade }: LiteBarInput): LiteBarLayout {
    const bundle = pages.length > 1;
    const hasCode = isHost && guestCodeActive;
    const upgrade = isHost && canUpgrade;
    return {
        left: bundle ? pages[0] : 'home',
        middle: !isHost ? null : guestCodeActive ? 'qr' : 'qrSettings',
        right: bundle ? pages[1] : hasCode ? 'share' : null,
        end: upgrade ? 'upgrade' : 'menu',
        sheetActions: upgrade ? [] : liteExtraActions({ bundle, hasCode, canDownload: isHost && canDownload }),
    };
}

// The host's actions the bar has no slot for: Download all, and Share link on the Bundle (a one-page plan has it in
// the bar). They go in ☰, or under the banner on phones while the logo stands in ☰'s place.
export function liteExtraActions({ bundle, hasCode, canDownload }: { bundle: boolean; hasCode: boolean; canDownload: boolean }): LiteSheetAction[] {
    const actions: LiteSheetAction[] = [];
    if (canDownload) actions.push('download');
    if (bundle && hasCode) actions.push('share');
    return actions;
}

// What the bar's far-right slot holds: ☰ for two or more rows, the one row itself, or nothing.
export function liteMenuSlot<T>(rows: readonly T[]): 'sheet' | T | null {
    if (rows.length > 1) return 'sheet';
    return rows[0] ?? null;
}

// Which lite module page a pathname is, or null.
export function liteModulePageOf(pathname: string): LiteModulePage | null {
    const match = /\/tools\/(gallery|wishbook)\/?$/.exec(pathname);
    return match ? (match[1] as LiteModulePage) : null;
}
