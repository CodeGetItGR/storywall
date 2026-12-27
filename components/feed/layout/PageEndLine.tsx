import type { ReactNode } from 'react';

// The invitation's closing line where it sits straight on the page, with no section around it: in the page's text colour.
export function PageEndLine({ children }: { children: ReactNode }) {
    return <div className="on-page py-6 text-ink">{children}</div>;
}
