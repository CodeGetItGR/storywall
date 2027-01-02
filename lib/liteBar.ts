import type { LiteModulePage } from '@/lib/eventCapabilities';

// The phone bar on a lite event's home (Wishbook, QR or the Bundle). Lite events have no posts or invitation, so the
// full event's bar has nothing to put in its middle or next-step slots; this one carries the host's guest code instead.
// Left to right: the StoryWall logo (the plan upgrade) · the QR code · Home (always the centre) · Share or the Bundle's
// second page · account. Without the logo, ☰ stands beside the account, as on the full event's bar, and Share or the
// page moves to the far left.

export type LiteBarSlot = 'upgrade' | 'qr' | 'home' | 'other' | 'menu' | 'account';

export type LiteSheetAction = 'download' | 'share';

type LiteBarInput = {
    pages: readonly LiteModulePage[];
    isHost: boolean;
    guestCodeActive: boolean;
    canDownload: boolean;
    canUpgrade: boolean;
};

export type LiteBarLayout = {
    // The bar's five slots, left to right, Home third. One with nothing in it keeps its width, so Home stays centred.
    slots: readonly LiteBarSlot[];
    // The QR button: the guest QR code, or the QR settings while the code is off.
    qr: 'qr' | 'qrSettings' | null;
    // The Bundle's second page (Home opens its first), or Share link on a one-page plan.
    other: LiteModulePage | 'share' | null;
    // ☰'s actions above the Event menu, in order. With the logo there is no ☰, and they sit under the banner instead.
    sheetActions: LiteSheetAction[];
};

// The logo is for a host who can buy the upgrade; everyone else gets ☰.
const UPGRADE_SLOTS: readonly LiteBarSlot[] = ['upgrade', 'qr', 'home', 'other', 'account'];
const MENU_SLOTS: readonly LiteBarSlot[] = ['other', 'qr', 'home', 'menu', 'account'];

export function liteBarLayout({ pages, isHost, guestCodeActive, canDownload, canUpgrade }: LiteBarInput): LiteBarLayout {
    const bundle = pages.length > 1;
    const hasCode = isHost && guestCodeActive;
    const upgrade = isHost && canUpgrade;
    return {
        slots: upgrade ? UPGRADE_SLOTS : MENU_SLOTS,
        qr: !isHost ? null : guestCodeActive ? 'qr' : 'qrSettings',
        other: bundle ? pages[1] : hasCode ? 'share' : null,
        sheetActions: upgrade ? [] : liteExtraActions({ bundle, hasCode, canDownload: isHost && canDownload }),
    };
}

// The host's actions the bar has no slot for: Download all, and Share link on the Bundle (a one-page plan has it in
// the bar). They go in ☰, or under the banner on phones while the bar has the logo and no ☰.
export function liteExtraActions({ bundle, hasCode, canDownload }: { bundle: boolean; hasCode: boolean; canDownload: boolean }): LiteSheetAction[] {
    const actions: LiteSheetAction[] = [];
    if (canDownload) actions.push('download');
    if (bundle && hasCode) actions.push('share');
    return actions;
}

// What the bar's ☰ slot holds: ☰ for two or more rows, the one row itself, or nothing.
export function liteMenuSlot<T>(rows: readonly T[]): 'sheet' | T | null {
    if (rows.length > 1) return 'sheet';
    return rows[0] ?? null;
}

// Which lite module page a pathname is, or null.
export function liteModulePageOf(pathname: string): LiteModulePage | null {
    const match = /\/tools\/(gallery|wishbook)\/?$/.exec(pathname);
    return match ? (match[1] as LiteModulePage) : null;
}
