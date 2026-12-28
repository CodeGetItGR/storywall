import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { GiftDetailsPart } from '@/components/designs/parts/GiftDetailsPart';
import { useInvitationGift } from '@/hooks/useInvitationGift';
import { ownTexts } from '@/lib/designs/values/words';

type Account = { holder: string; bank: string; iban: string; note?: string | null };

function Gift({ base, words, ctx, account }: Pick<FeedDrawing, 'base' | 'words' | 'ctx'> & { account: Account }) {
    const details = () => <GiftDetailsPart {...account} labels={ctx.labels} />;
    return <DesignSection {...base} values={{ texts: ownTexts(words, base.lang, base.section), items: [] }} parts={{ 'gift-details': details }} />;
}

// Where to send a gift. It is saved in the invitation itself, or with the event's gifts, whose block has the design's look too.
export function DesignGift(drawing: FeedDrawing) {
    const { section, design, plain } = drawing;
    if (section.type === 'gift') {
        const { accountHolder, bank, iban } = section.data;
        return <Gift {...drawing} account={{ holder: accountHolder ?? '', bank, iban }} />;
    }
    return design.signedOut ? plain : <EventGift {...drawing} />;
}

// Without an account a host gets the app's card that adds one, and a guest nothing.
function EventGift({ base, words, ctx, design: { event, typedGift }, plain }: FeedDrawing) {
    const { account } = useInvitationGift(event.id, typedGift);
    if (!account) return plain;
    const { accountHolder: holder, bankName: bank, iban, note } = account;
    return <Gift base={base} words={words} ctx={ctx} account={{ holder, bank, iban, note }} />;
}
