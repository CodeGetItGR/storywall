import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { DesignSection } from '@/components/designs/DesignSection';
import type { DesignParts } from '@/components/designs/parts/parts';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { WishForm } from '@/components/designs/parts/WishForm';
import type { SheetProps } from '@/components/designs/proof/CountdownSheet';
import { useDesignWords } from '@/hooks/useDesignWords';
import { type DesignWish, wishesValues } from '@/lib/designs/values/wishes';

// What the wishbook allows until the app's settings say otherwise
const MAX_LENGTH = 2000;

// The guests' wishes, and for a guest a form that puts one more in front. It stays on the page: nothing is sent.
export function WishesSheet({ words, event, editing, ...section }: SheetProps) {
    const { lang } = section;
    const { previous, next } = useDesignWords();
    const book = useTranslations('WishbookPage');
    const feed = useTranslations('FeedModuleBlocks');
    const [sent, setSent] = useState<readonly DesignWish[]>([]);
    const wishes = [...sent, ...event.wishes];
    // Hosts get no form, so without a wish there is nothing for them.
    if (editing && !wishes.length) return null;

    async function send(message: string) {
        setSent((before) => [{ id: `sent-${before.length + 1}`, guestName: null, message }, ...before]);
    }
    const formWords = {
        field: book('messageAriaLabel'),
        placeholder: feed('wishWriteYours'),
        send: book('addToWishbook'),
        sent: book('wishSentTitle'),
    };
    const parts: DesignParts = {
        'wish-form': () => !editing && <WishForm words={formWords} maxLength={MAX_LENGTH} onSend={send} />,
        'scroll-buttons': () => <ScrollButtons previous={previous} next={next} />,
    };
    return (
        <DesignSection
            {...section}
            values={wishesValues(
                wishes,
                sent.map(({ id }) => id),
                words,
                lang,
            )}
            parts={parts}
        />
    );
}
