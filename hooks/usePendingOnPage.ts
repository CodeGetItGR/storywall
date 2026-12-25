import { useCallback, useState } from 'react';

// Something a page's address asked for that has to wait a moment. Leaving that page forgets it, so it never comes up on
// another one.
export function usePendingOnPage(pathname: string) {
    const [page, setPage] = useState<string | null>(null);
    if (page !== null && page !== pathname) setPage(null);

    const ask = useCallback(() => setPage(pathname), [pathname]);
    const settle = useCallback(() => setPage(null), []);
    return { pending: page === pathname, ask, settle };
}
