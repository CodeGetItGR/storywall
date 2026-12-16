import type { LiteModulePage } from '@/lib/eventCapabilities';

// The phone bar on a lite event's home (Wishbook, QR or the Bundle). Lite events have no posts or invitation, so the
// full event's bar has nothing to put in its middle or next-step slots; this one carries the host's guest code instead.
// Slots, left to right: account · a page · the QR code (always the centre) · the other page or Share · ☰.

export type LiteSheetAction = 'download' | 'share' | 'upgrade';

type LiteBarInput = {
    pages: readonly LiteModulePage[];
    isHost: boolean;
    guestCodeActive: boolean;
    canDownload: boolean;
    canUpgrade: boolean;
};

export type LiteBarLayout = {
    // The page left of the centre: the only page, or the Bundle's first.
    left: LiteModulePage;
    // The big round centre button: the guest QR code, or the QR settings while the code is off.
    middle: 'qr' | 'qrSettings' | null;
    // Right of the centre: the Bundle's second page, or Share link on a one-page plan.
    right: LiteModulePage | 'share' | null;
    // ☰'s actions above the Event menu, in order.
    sheetActions: LiteSheetAction[];
};

export function liteBarLayout({ pages, isHost, guestCodeActive, canDownload, canUpgrade }: LiteBarInput): LiteBarLayout {
    const bundle = pages.length > 1;
    const hasCode = isHost && guestCodeActive;
    const sheetActions: LiteSheetAction[] = [];
    if (isHost && canDownload) sheetActions.push('download');
    if (bundle && hasCode) sheetActions.push('share');
    if (isHost && canUpgrade) sheetActions.push('upgrade');
    return {
        left: pages[0],
        middle: !isHost ? null : guestCodeActive ? 'qr' : 'qrSettings',
        right: bundle ? pages[1] : hasCode ? 'share' : null,
        sheetActions,
    };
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
