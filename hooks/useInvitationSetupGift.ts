'use client';

import { useCallback } from 'react';

import type { InvitationSetupDraft, SetupAccount } from '@/hooks/useInvitationSetupDraft';
import { extraFormSection, extraModule } from '@/lib/invitationSetup/extras';
import { editSection } from '@/lib/invitationSetup/sectionEdits';

// The bank account for gifts: the event's own gift account where the event has that tool, else the invitation's section.
export function useInvitationSetupGift({ store, document, context, giftAccount, setGiftAccount }: InvitationSetupDraft) {
    const isTool = extraModule('gift', context) !== null;
    const section = extraFormSection(document, 'gift');
    const sectionId = section?.id ?? '';
    const account: SetupAccount = isTool
        ? giftAccount
        : { accountHolder: section?.data.accountHolder ?? '', bankName: section?.data.bank ?? '', iban: section?.data.iban ?? '' };

    const change = useCallback(
        (patch: Partial<SetupAccount>) => {
            if (isTool) {
                setGiftAccount((now) => ({ ...now, ...patch }));
                return;
            }
            store.getState().sync(
                editSection(sectionId, 'gift', ({ data }) => {
                    if (patch.accountHolder !== undefined) data.accountHolder = patch.accountHolder;
                    if (patch.bankName !== undefined) data.bank = patch.bankName;
                    if (patch.iban !== undefined) data.iban = patch.iban;
                }),
            );
        },
        [isTool, sectionId, setGiftAccount, store],
    );
    // The gift account is saved whole or not at all.
    const needsAll = isTool && Object.values(account).some((value) => value.trim() !== '');

    return { account, change, needsAll };
}
