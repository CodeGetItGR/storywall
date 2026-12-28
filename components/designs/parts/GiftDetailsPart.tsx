'use client';

import { useCopyText } from '@/hooks/useCopyText';
import { useFitTextWidth } from '@/hooks/useFitTextWidth';
import { formatIban } from '@/lib/giftAccount';
import type { InvitationLabels } from '@/lib/invitation/labels';

type GiftDetailsPartProps = {
    // Whose account it is.
    holder: string;
    bank: string;
    iban: string;
    // What the hosts wrote about it.
    note?: string | null;
    labels: InvitationLabels;
};

// Where a guest sends a gift of money. Whoever draws it says so only when there is an account to send it to.
export function GiftDetailsPart({ holder, bank, iban, note, labels }: GiftDetailsPartProps) {
    const number = formatIban(iban);
    return (
        <>
            {/* What the hosts say, who and which bank */}
            {[note ?? '', holder, bank].map(
                (text, index) =>
                    text.trim() && (
                        <p key={index} data-part="message" className="dz_message whitespace-pre-line">
                            {text.trim()}
                        </p>
                    ),
            )}
            {/* Its size is found once, when it is drawn, so another number is drawn anew */}
            {number && <AccountNumber key={number} number={number} labels={labels} />}
        </>
    );
}

function AccountNumber({ number, labels }: { number: string; labels: InvitationLabels }) {
    const { copied, copy } = useCopyText(number);
    const numberRef = useFitTextWidth<HTMLParagraphElement>();
    // A browser that doesn't let a page copy: the number is selected, and the guest copies it with the browser's own.
    function handleCopy() {
        copy().catch(() => numberRef.current && getSelection()?.selectAllChildren(numberRef.current));
    }
    return (
        <>
            {/* The number, on one line as long as that can be read */}
            <p ref={numberRef} data-part="message" className="dz_message dz_iban">
                <span className="text-block">{number}</span>
            </p>
            {/* The button, whose name stays: a new one would be read again beside what is said below it */}
            <button type="button" onClick={handleCopy} data-part="button" className="dz_button" aria-label={labels.copy}>
                {copied ? labels.copied : labels.copy}
            </button>
            <span role="status" className="dz_sr">
                {copied && labels.copied}
            </span>
        </>
    );
}
