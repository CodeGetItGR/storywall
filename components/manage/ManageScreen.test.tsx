import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ManageScreen } from '@/components/manage/ManageScreen';
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';

const mocks = vi.hoisted(() => ({ event: {} as Record<string, unknown> }));

vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({ activeEvent: mocks.event, eventId: 'e1', isHost: true }),
}));
vi.mock('@/hooks/useManageNav', () => ({
    useManageNav: () => ({
        isDraft: false,
        isDeleted: false,
        canDelete: true,
        rsvpAvailable: false,
        giftSection: { isLoading: false, gift: null },
        visibleSections: ['billing'],
    }),
}));
vi.mock('@/hooks/useManageSectionRoute', () => ({
    useManageSectionRoute: () => ({ section: 'billing', navigateToSection: vi.fn(), cancelledCheckout: false }),
}));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: undefined }) }));
vi.mock('@/hooks/useEventInvitations', () => ({ useEventInvitations: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useEventMembers', () => ({ useEventMembers: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useRsvps', () => ({ useEventRsvps: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: null, isLoading: false }) }));
vi.mock('@/components/manage/nav/ManageShell', () => ({ ManageShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/manage/DeletedEventManageScreen', () => ({ DeletedEventManageScreen: () => null }));
vi.mock('@/components/manage/ThemeSection', () => ({ ThemeSection: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/DangerZoneTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/GiftTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/MembersTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/RsvpTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab', () => ({
    default: ({ takesGuests }: { takesGuests?: boolean }) => <p>takes guests: {String(takesGuests)}</p>,
}));

afterEach(cleanup);

function renderWith(moduleKeys: string[] | null) {
    cleanup();
    const capabilities = moduleKeys && capabilitiesOf(moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true })));
    mocks.event = { id: 'e1', status: 'ACTIVE', suspended: false, schedule: {}, modules: [], capabilities };
    render(<ManageScreen />);
}

describe('ManageScreen', () => {
    it('tells Billing whether the event takes guests', () => {
        renderWith(['posts', 'gallery']);
        expect(screen.getByText('takes guests: true')).toBeInTheDocument();

        renderWith(['save_my_date', 'gallery']);
        expect(screen.getByText('takes guests: false')).toBeInTheDocument();

        // Without capabilities it counts as a full event.
        renderWith(null);
        expect(screen.getByText('takes guests: true')).toBeInTheDocument();
    });
});
