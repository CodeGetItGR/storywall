import { useCallback, useEffect, useRef, useState } from 'react';

import { goToThanks } from '@/lib/designs/runtime/reply';

// Once a reply is sent its thanks stand where the form was: the guest is taken there.
export function useReplyThanks() {
    const reply = useRef<HTMLDivElement>(null);
    const [isSent, setIsSent] = useState(false);
    useEffect(() => {
        if (isSent && reply.current) goToThanks(reply.current);
    }, [isSent]);
    const onSent = useCallback(() => setIsSent(true), []);
    return { reply, isSent, onSent };
}
