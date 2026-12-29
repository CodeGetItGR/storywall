'use client';

import { useMemo } from 'react';

import { useGiftAccount } from '@/hooks/useGiftAccount';
import type { EventGiftAccountResponseDto } from '@/lib/api/types';

export type InvitationGiftAccount = Pick<EventGiftAccountResponseDto, 'iban' | 'accountHolder' | 'bankName' | 'note'>;
export type TypedGiftAccount = Omit<InvitationGiftAccount, 'note'>;

// The gift account the invitation shows in place, null without one. typed: what the host has in the setup guide, not
// saved yet, shown instead; the guide doesn't have the note, so the saved one stays.
export function useInvitationGift(eventId: string | null, typed?: TypedGiftAccount) {
    const { data, isLoading } = useGiftAccount(eventId);
    const saved = data ?? null;
    const account = useMemo<InvitationGiftAccount | null>(() => (typed ? { ...typed, note: saved?.note ?? null } : saved), [saved, typed]);

    return { account, loading: !typed && isLoading };
}
