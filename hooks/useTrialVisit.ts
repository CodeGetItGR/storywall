'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import type { TrialVisit } from '@/lib/invitationTrial/openTrial';
import { replacePageUrl } from '@/lib/overlayHistory';
import { routes } from '@/lib/routes';
import { trialIdOfPath, TRY_DESIGN_PARAM } from '@/lib/tryDesignAddress';

type Visit = TrialVisit & {
    // The same number: the same screen, with everything typed on it.
    visit: number;
    // The invitation this visit started, whose address the page takes.
    adopted: string | null;
};

// What the address of /try opens. An invitation started here gets its own address in place, without being opened again.
export function useTrialVisit() {
    const pathname = usePathname();
    const search = useSearchParams();
    const { isRefreshingSession } = useAuth();
    const pathId = trialIdOfPath(pathname);
    const design = pathId ? null : search.get(TRY_DESIGN_PARAM);
    // The address last acted on.
    const [address, setAddress] = useState({ pathId, design });
    const [current, setCurrent] = useState<Visit>({ id: pathId, design, visit: 0, adopted: null });

    if (address.pathId !== pathId || address.design !== design) {
        setAddress({ pathId, design });
        if (pathId === null || pathId !== current.adopted) setCurrent({ id: pathId, design, visit: current.visit + 1, adopted: null });
    }

    const adopt = useCallback((id: string) => setCurrent((now) => (now.id === id ? now : { ...now, id, adopted: id })), []);

    const { adopted } = current;
    useEffect(() => {
        // See AuthContextValue.isRefreshingSession.
        if (adopted && adopted !== pathId && !isRefreshingSession) replacePageUrl(routes.tryTrial(adopted));
    }, [adopted, isRefreshingSession, pathId]);

    return { id: current.id, design: current.design, visit: current.visit, adopt };
}
