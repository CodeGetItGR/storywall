import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppShell } from '@/components/layout/AppShell';

const mocks = vi.hoisted(() => ({ barless: false }));

vi.mock('next/navigation', () => ({
    useRouter: () => ({ replace: vi.fn() }),
    usePathname: () => '/events/e1/manage',
    useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/hooks/useIsBarlessPage', () => ({ useIsBarlessPage: () => mocks.barless }));
vi.mock('@/hooks/useOverviewFabRoom', () => ({ useOverviewFabRoom: () => false }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'u1', role: 'USER' }, isBootstrapping: false }) }));
vi.mock('@/hooks/useAdminDemoEventAccess', () => ({ useAdminDemoEventAccess: () => ({ isChecking: false, isAdminAllowed: false }) }));
vi.mock('@/components/account/AccountPanelShell', () => ({ AccountPanelShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/providers/AccountPanelProvider', () => ({ AccountPanelProvider: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('@/components/layout/DesktopNavRail', () => ({ DesktopNavRail: () => null }));
vi.mock('@/components/layout/MobileTabBar', () => ({ MobileTabBar: () => null }));
vi.mock('@/components/review/ReviewPrompt', () => ({ ReviewPrompt: () => null }));

const TAB_BAR_ROOM = 'pb-[calc(var(--tab-bar-h)+var(--overview-fab-room,0px))]';

function renderMain() {
    render(
        <NextIntlClientProvider locale="en" messages={{}}>
            <AppShell>
                <p>page</p>
            </AppShell>
        </NextIntlClientProvider>,
    );
    return screen.getByRole('main');
}

describe('AppShell room for the phone bar', () => {
    afterEach(() => {
        cleanup();
        mocks.barless = false;
    });

    it('keeps room under a page with the bar', () => {
        const main = renderMain();
        expect(main).toHaveClass(TAB_BAR_ROOM);
        expect(main).not.toHaveClass('[--tab-bar-h:0px]');
    });

    // The page inside counts from the same length, so it has to be zero there too.
    it('keeps none under a page without it', () => {
        mocks.barless = true;
        const main = renderMain();
        expect(main).not.toHaveClass(TAB_BAR_ROOM);
        expect(main).toHaveClass('[--tab-bar-h:0px]');
    });
});
