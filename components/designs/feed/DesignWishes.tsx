import { useTranslations } from 'next-intl';

import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import type { DesignParts } from '@/components/designs/parts/parts';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { WishForm } from '@/components/designs/parts/WishForm';
import { WishLinkPart } from '@/components/designs/parts/WishLinkPart';
import { useDesignWishes } from '@/hooks/useDesignWishes';
import { wishesValues } from '@/lib/designs/values/wishes';

// The wishes: all of them for a host, their own for a guest, who also gets a form. With neither wishes nor a form it is the
// app's own block, which says there are none yet.
export function DesignWishes(drawing: FeedDrawing) {
    // Nobody signed out reads or writes one.
    return drawing.design.signedOut ? drawing.plain : <MemberWishes {...drawing} />;
}

function MemberWishes({ base, words, app, design, plain }: FeedDrawing) {
    const book = useTranslations('WishbookPage');
    const feed = useTranslations('FeedModuleBlocks');
    const { wishes, sentIds, loading, isHost, writeHref, listHref, total, maxLength, send } = useDesignWishes(design);
    if (!wishes.length && !writeHref && !listHref && !loading) return plain;

    const formWords = {
        field: book('messageAriaLabel'),
        placeholder: feed('wishWriteYours'),
        send: book('addToWishbook'),
        sent: book('wishSentTitle'),
    };
    const parts: DesignParts = {
        'wish-form': () => writeHref && <WishForm words={formWords} maxLength={maxLength} onSend={send} />,
        'wish-links': () => listHref && <WishLinkPart href={listHref} label={feed(isHost ? 'wishAll' : 'wishMine', { count: total })} />,
        'scroll-buttons': () => <ScrollButtons previous={app.previous} next={app.next} />,
    };
    return <DesignSection {...base} values={wishesValues(wishes, sentIds, words, base.lang, base.section)} parts={parts} />;
}
