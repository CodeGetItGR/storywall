import { useCallback, useEffect, useRef, useState } from 'react';

import { celebrate, goToThanks, isAtReply } from '@/lib/designs/runtime/reply';

// Once a reply is sent its thanks stand where the form was: the guest is taken there, and a yes is celebrated. Not one who
// has gone on to something else: the answer to a reply can come late.
export function useReplyThanks() {
    const reply = useRef<HTMLDivElement>(null);
    const [sent, setSent] = useState<{ isYes: boolean; isHere: boolean } | null>(null);
    useEffect(() => {
        if (!sent?.isHere || !reply.current) return;
        goToThanks(reply.current);
        return sent.isYes ? celebrate(reply.current) : undefined;
    }, [sent]);
    // Looked at while the form still stands there: its thanks are much shorter, and can be off the screen.
    const onSent = useCallback((isYes: boolean) => setSent({ isYes, isHere: reply.current !== null && isAtReply(reply.current) }), []);
    return { reply, isSent: sent !== null, onSent };
}
