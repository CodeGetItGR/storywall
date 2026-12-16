import type { LiteModulePage } from '@/lib/eventCapabilities';

// The phone bar on a lite event's home (Wishbook, QR or the Bundle). Lite events have no posts or invitation, so the
// full event's bar has nothing to put in its middle or next-step slots; this one carries the host's guest code instead.

export type LiteBarLeftItem = 'home' | LiteModulePage;
export type LiteSheetAction = 'download' | 'share' | 'upgrade';

type LiteBarInput = {
    pages: readonly LiteModulePage[];
    isHost: boolean;
    guestCodeActive: boolean;
    canDownload: boolean;
    canUpgrade: boolean;
};

export type LiteBarLayout = {
    // Home on a one-page plan; the Bundle's two pages in Home's place.
    left: LiteBarLeftItem[];
    // The big round middle button: the guest QR code.
    middle: 'qr' | null;
    // The right slot: Share link, only on a one-page plan (the Bundle's bar has no room left).
    right: 'share' | null;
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
        left: bundle ? [...pages] : ['home'],
        middle: hasCode ? 'qr' : null,
        right: !bundle && hasCode ? 'share' : null,
        sheetActions,
    };
}

// Which lite module page a pathname is, or null.
export function liteModulePageOf(pathname: string): LiteModulePage | null {
    const match = /\/tools\/(gallery|wishbook)\/?$/.exec(pathname);
    return match ? (match[1] as LiteModulePage) : null;
}
