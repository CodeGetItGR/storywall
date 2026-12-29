'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { FeedModuleCard, FeedModuleTitle } from '@/components/feed/modules/FeedModuleCard';
import { GiftCopyIbanButton, GiftField } from '@/components/gifts/GiftAccountParts';
import { useFitTextWidth } from '@/hooks/useFitTextWidth';
import type { InvitationGiftAccount } from '@/hooks/useInvitationGift';
import { formatIban } from '@/lib/giftAccount';

type FeedGiftBlockProps = { name: string; account: InvitationGiftAccount; underTools?: boolean };

const LABEL = 'text-ink-muted';
const VALUE = 'mt-1 text-[17px] leading-6 font-semibold text-ink';

// The invitation's Gifts block: the event's gift account in place. What the setup guide's host hasn't typed yet has only
// its label.
export function FeedGiftBlock({ name, account, underTools }: FeedGiftBlockProps) {
    const t = useTranslations('GiftsPage');
    const note = account.note?.trim();
    const iban = formatIban(account.iban);

    return (
        <FeedModuleCard underTools={underTools}>
            {/* Icon and title */}
            <div className="flex flex-col items-center gap-1">
                <Image src="/icons/modules/wishlist.svg" alt={name} width={40} height={40} className="feed-module-icon h-10 w-10" unoptimized />
                <FeedModuleTitle>{name}</FeedModuleTitle>
            </div>

            {/* Note */}
            {note && <p className="feed-gift-text max-w-md text-[15px] leading-6 whitespace-pre-line text-ink">{note}</p>}

            {/* Bank details */}
            <div className="feed-gift-text w-full space-y-3">
                <GiftField label={t('fields.bankName')} labelClassName={LABEL}>
                    <p className={VALUE}>{account.bankName}</p>
                </GiftField>
                <GiftField label={t('fields.accountHolder')} labelClassName={LABEL}>
                    <p className={VALUE}>{account.accountHolder}</p>
                </GiftField>
                <GiftField label={t('fields.iban')} labelClassName={LABEL}>
                    {/* It is fitted once, when drawn: a new IBAN draws it again */}
                    <FittedIban key={iban} iban={iban} />
                </GiftField>
            </div>

            {/* Copy */}
            {iban && <GiftCopyIbanButton iban={iban} className="feed-gift-copy border border-border bg-transparent" />}
        </FeedModuleCard>
    );
}

// On one line where it can be read on one, else on two.
function FittedIban({ iban }: { iban: string }) {
    const ref = useFitTextWidth<HTMLDivElement>();

    return (
        <div ref={ref} className={VALUE}>
            <span data-fit-text="" className="inline-block max-w-full whitespace-nowrap">
                {iban}
            </span>
        </div>
    );
}
