'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { AccountPanelShell } from '@/components/account/AccountPanelShell';
import { DemoBanner } from '@/components/demo/DemoBanner';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { useDemoMediaUrlRefresh } from '@/hooks/useDemoMediaUrlRefresh';
import { useResetDemo } from '@/hooks/useResetDemo';
import { hasDemoInvitation } from '@/lib/demo/demoInvitation';
import { isDemoGuestPagePath } from '@/lib/demo/demoRouting';
import type { DemoSession } from '@/lib/demo/demoSession';
import { AccountPanelProvider } from '@/providers/AccountPanelProvider';
import { ComposerProvider } from '@/providers/ComposerProvider';
import { DemoAuthProvider } from '@/providers/demo/DemoAuthProvider';
import { DemoEventProvider } from '@/providers/demo/DemoEventProvider';
import { FeedEditorFlagProvider, useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';
import { ModalProvider } from '@/providers/ModalProvider';

type DemoShellProps = {
    session: DemoSession;
    etag: string | null;
    presignedUrlsValidUntil: string | null;
    children: ReactNode;
};

export function DemoShell({ session, etag, presignedUrlsValidUntil, children }: DemoShellProps) {
    useDemoMediaUrlRefresh(session, etag, presignedUrlsValidUntil);
    const handleReset = useResetDemo(session.eventTypeKey);
    // A demo event without a designed invitation keeps the feed it always had.
    const showsInvitation = useFeedEditorEnabled() && hasDemoInvitation(session);
    const isGuestPage = isDemoGuestPagePath(usePathname());

    return (
        <DemoAuthProvider session={session}>
            <DemoEventProvider session={session}>
                <FeedEditorFlagProvider enabled={showsInvitation}>
                    <ComposerProvider>
                        <ModalProvider>
                            {isGuestPage ? (
                                // Guest page: full screen, as a scanned code opens it on a real event.
                                <div className="h-dvh bg-background">{children}</div>
                            ) : (
                                <AccountPanelProvider>
                                    <AccountPanelShell>
                                        <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
                                            {/* Demo notice */}
                                            <DemoBanner onResetAction={handleReset} />
                                            {/* Content */}
                                            <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background pb-(--tab-bar-h) md:pb-0">
                                                {children}
                                            </main>
                                            <MobileTabBar />
                                        </div>
                                    </AccountPanelShell>
                                </AccountPanelProvider>
                            )}
                        </ModalProvider>
                    </ComposerProvider>
                </FeedEditorFlagProvider>
            </DemoEventProvider>
        </DemoAuthProvider>
    );
}
