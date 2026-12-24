'use client';

import { type ComponentProps, lazy, Suspense } from 'react';

// The setup wizard's code loads only when it opens.
const InvitationSetup = lazy(() => import('@/components/feed/setup/InvitationSetup').then((module) => ({ default: module.InvitationSetup })));

// While that code loads, the feed stays on screen.
export function LazyInvitationSetup(props: ComponentProps<typeof InvitationSetup>) {
    return (
        <Suspense fallback={null}>
            <InvitationSetup {...props} />
        </Suspense>
    );
}
