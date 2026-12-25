'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';

import { AccountPanelShell } from '@/components/account/AccountPanelShell';
import { AuthLoadingState } from '@/components/layout/AuthLoadingState';
import { DesktopNavRail } from '@/components/layout/DesktopNavRail';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { ReviewPrompt } from '@/components/review/ReviewPrompt';
import { useAdminDemoEventAccess } from '@/hooks/useAdminDemoEventAccess';
import { useAuth } from '@/hooks/useAuth';
import { useIsBarlessPage } from '@/hooks/useIsBarlessPage';
import { useOverviewFabRoom } from '@/hooks/useOverviewFabRoom';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { AccountPanelProvider } from '@/providers/AccountPanelProvider';

// Only admins on a demo event see it, so nobody else downloads it.
const DemoActAsBar = dynamic(() => import('@/components/demo/DemoActAsBar').then((module) => module.DemoActAsBar));

export function AppShell({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const { user, isBootstrapping } = useAuth();
    const isAuthenticated = Boolean(user);
    const adminAccess = useAdminDemoEventAccess(pathname);
    const isBlockedAdmin = user?.role === 'ADMIN' && !adminAccess.isAdminAllowed;
    // No room is kept where MobileTabBar stays off: account pages, checkout and a draft.
    const reservesTabBar = !useIsBarlessPage();
    // Room for the floating Overview button above the tab bar, so it never covers the last row.
    const reservesOverviewFab = useOverviewFabRoom();

    useEffect(() => {
        if (isBootstrapping) return;
        if (!isAuthenticated) {
            const next = `${pathname}${searchParams.size ? `?${searchParams.toString()}` : ''}`;
            router.replace(routes.auth.login({ next }));
            return;
        }
        if (isBlockedAdmin && !adminAccess.isChecking) {
            router.replace(routes.admin);
        }
    }, [adminAccess.isChecking, isAuthenticated, isBlockedAdmin, isBootstrapping, pathname, router, searchParams]);

    if (isBootstrapping || !isAuthenticated || isBlockedAdmin) {
        return <AuthLoadingState />;
    }

    const shellContent = (
        <div className="desktop-account-shell flex h-full min-h-0 overflow-hidden bg-background">
            <DesktopNavRail />
            <main
                className={cn(
                    'desktop-account-page h-full min-w-0 flex-1 overflow-y-auto overscroll-contain bg-background md:ml-20 md:pb-0',
                    // Without the bar its room is zero for the page inside too (EventThemeScope pulls back over it).
                    reservesTabBar ? 'pb-[calc(var(--tab-bar-h)+var(--overview-fab-room,0px))]' : '[--tab-bar-h:0px]',
                    // A page that keeps the tab bar hidden (the feed's invitation) gets its room back.
                    reservesOverviewFab && '[--overview-fab-room:3.5rem]',
                )}
            >
                {/* Demo authoring (admins on a demo event only) */}
                {adminAccess.isAdminAllowed && adminAccess.eventId && <DemoActAsBar key={adminAccess.eventId} eventId={adminAccess.eventId} />}
                {/* A grid, so a lone child (the event theme scope) stretches to the full min-height.
                    Grid items with auto margins (mx-auto max-w-*) shrink-to-fit, so *:w-full keeps pages full width. */}
                <div className="grid min-h-full grid-cols-1 *:w-full lg:max-w-none">{children}</div>
            </main>
            <MobileTabBar />
            {/* Review prompt */}
            <ReviewPrompt />
        </div>
    );

    return (
        <AccountPanelProvider>
            <AccountPanelShell>{shellContent}</AccountPanelShell>
        </AccountPanelProvider>
    );
}
