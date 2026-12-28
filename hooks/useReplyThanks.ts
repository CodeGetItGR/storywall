import { useCallback, useEffect, useRef, useState } from 'react';

import { celebrate, goToThanks } from '@/lib/designs/runtime/reply';

// Once a reply is sent its thanks stand where the form was: the guest is taken there, and a yes is celebrated.
export function useReplyThanks() {
    const reply = useRef<HTMLDivElement>(null);
    const [sent, setSent] = useState<{ isYes: boolean } | null>(null);
    useEffect(() => {
        if (!sent || !reply.current) return;
        goToThanks(reply.current);
        return sent.isYes ? celebrate(reply.current) : undefined;
    }, [sent]);
    const onSent = useCallback((isYes: boolean) => setSent({ isYes }), []);
    return { reply, isSent: sent !== null, onSent };
}
