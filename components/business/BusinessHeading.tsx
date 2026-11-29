import type { ReactNode } from 'react';

// A section heading on the business page: small and quiet, so the rows under it carry the page.
export function BusinessHeading({ id, children }: { id: string; children: ReactNode }) {
    return (
        <h2 id={id} className="text-[13px] font-bold text-ink-muted">
            {children}
        </h2>
    );
}
