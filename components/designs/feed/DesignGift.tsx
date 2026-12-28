import type { ReactNode } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { GiftDetailsFields } from '@/components/designs/parts/GiftDetailsFields';
import { GiftDetailsPart } from '@/components/designs/parts/GiftDetailsPart';
import { useInvitationGift } from '@/hooks/useInvitationGift';
import { hostTextStyle } from '@/lib/designs/textStyle';
import { ownTexts } from '@/lib/designs/values/words';

function Gift({ base, words, details }: Pick<FeedDrawing, 'base' | 'words'> & { details: ReactNode }) {
    return (
        <DesignSection {...base} values={{ texts: ownTexts(words, base.lang, base.section), items: [] }} parts={{ 'gift-details': () => details }} />
    );
}

// Where to send a gift. It is saved in the invitation itself, where the host types it, or with the event's gifts, whose
// block has the design's look too.
export function DesignGift(drawing: FeedDrawing) {
    const { section, design, plain, ctx, isEditing } = drawing;
    if (section.type === 'gift') {
        const { accountHolder, bank, iban } = section.data;
        const { accountHolder: holder, bank: bankName, iban: number } = section.textStyles;
        const styles = { holder: hostTextStyle(holder), bank: hostTextStyle(bankName), iban: hostTextStyle(number) };
        const account = { holder: accountHolder ?? '', bank, iban, styles, labels: ctx.labels };
        const details = isEditing ? <GiftDetailsFields section={section} ctx={ctx} /> : <GiftDetailsPart {...account} />;
        return <Gift {...drawing} details={details} />;
    }
    return design.signedOut ? plain : <EventGift {...drawing} />;
}

// Without an account a host gets the app's card that adds one, and a guest nothing.
function EventGift({ base, words, ctx, design: { event, typedGift }, plain }: FeedDrawing) {
    const { account } = useInvitationGift(event.id, typedGift);
    if (!account) return plain;
    const { accountHolder: holder, bankName: bank, iban, note } = account;
    return <Gift base={base} words={words} details={<GiftDetailsPart {...{ holder, bank, iban, note }} labels={ctx.labels} />} />;
}
