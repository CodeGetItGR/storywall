import { useCallback, useEffect, useRef, useState } from 'react';

import { focusOnce } from '@/lib/focusOnce';

// The page behind an opening (CurtainOpening): it waits until the guest opens that, and has the focus once it is gone.
export function useBehindOpening(hasOpening: boolean) {
    const page = useRef<HTMLDivElement>(null);
    const [stage, setStage] = useState<'waiting' | 'open' | 'over'>('waiting');
    const open = useCallback(() => setStage('open'), []);
    const end = useCallback(() => setStage('over'), []);
    const isOver = !hasOpening || stage === 'over';
    // After the opening has left the page: while it is there, nothing else can have the focus.
    useEffect(() => {
        if (hasOpening && isOver) focusOnce(page.current);
    }, [hasOpening, isOver]);
    return { page, isWaiting: !isOver && stage === 'waiting', isOver, open, end };
}
