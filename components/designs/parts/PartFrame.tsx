import '@/components/saveMyDate/invitation/invitation.css';

import type { ReactNode } from 'react';

// Around a part that needs the invitation's own styles, such as the reply form. It gives them the design's colours
// (design.css). Not for a button or a link alone: it is measured, so it takes all the width there is.
export function PartFrame({ children }: { children: ReactNode }) {
    return <div className="smd-invitation dz_part">{children}</div>;
}
