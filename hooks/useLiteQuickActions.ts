'use client';

import { useGuestCodeActions } from '@/hooks/useGuestCodeActions';
import type { LiteHomeState, LiteQuickActionKey } from '@/hooks/useLiteHome';

// The quick actions row's own state: the guest code sheet, the share link and what each button does.
// The upgrade is a link, so it has no handler.
export function useLiteQuickActions(home: LiteHomeState) {
    const { qrOpen, openQr, closeQr, copied, share } = useGuestCodeActions(home.guestLink, home.event.title);

    const handlers: Partial<Record<LiteQuickActionKey, () => void>> = { qr: openQr, share, download: home.onDownload };

    return { qrOpen, closeQr, copied, handlers };
}
