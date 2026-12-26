'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { FORM_STACK } from '@/components/feed/setup/setupStyles';
import { useInvitationSetupGift } from '@/hooks/useInvitationSetupGift';
import { isValidIban } from '@/lib/giftAccount';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The bank account for gifts.
export function GiftForm({ wizard }: SetupFormProps) {
    const t = useTranslations('GiftsPage');
    const { account, change, needsAll } = useInvitationSetupGift(wizard.draft);
    const setHolder = useCallback((accountHolder: string) => change({ accountHolder }), [change]);
    const setBank = useCallback((bankName: string) => change({ bankName }), [change]);
    const setIban = useCallback((iban: string) => change({ iban }), [change]);
    const checkIban = useCallback((iban: string) => (iban.trim() && !isValidIban(iban) ? t('invalidIban') : null), [t]);

    return (
        <div className={FORM_STACK}>
            <SetupField
                label={t('fields.accountHolder')}
                part="accountHolder"
                value={account.accountHolder}
                onChange={setHolder}
                required={needsAll}
                maxLength={255}
            />
            <SetupField label={t('fields.bankName')} part="bank" value={account.bankName} onChange={setBank} required={needsAll} maxLength={255} />
            <SetupField
                label={t('fields.iban')}
                part="iban"
                value={account.iban}
                onChange={setIban}
                check={checkIban}
                required={needsAll}
                maxLength={64}
                autoCapitalize="characters"
                spellCheck={false}
            />
        </div>
    );
}
