'use client';

import { useCallback, useState } from 'react';

import { useGuestCodeShare } from '@/hooks/useGuestCodeShare';
import type { QrLinkResponseDto } from '@/lib/api/types';

// A lite event's guest code actions, shared by the home's tiles and the phone bar: the QR sheet and the share link.
export function useGuestCodeActions(guestLink: QrLinkResponseDto | null, title?: string) {
    const [qrOpen, setQrOpen] = useState(false);
    const openQr = useCallback(() => setQrOpen(true), []);
    const closeQr = useCallback(() => setQrOpen(false), []);
    const { copied, share } = useGuestCodeShare(guestLink, title);

    return { qrOpen, openQr, closeQr, copied, share };
}
