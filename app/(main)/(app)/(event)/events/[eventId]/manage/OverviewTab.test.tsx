import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';
import type { EventCapabilitiesDto, EventDetailResponseDto, EventScheduleDto, EventStatus, EventUsageResponseDto } from '@/lib/api/types';

import OverviewTab from './OverviewTab';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useEventOverviewPlan', () => ({
    useEventOverviewPlan: () => ({
        currentPlan: undefined,
        currentOption: null,
        savedOptionId: null,
        durationOptions: [],
        durationUnavailable: false,
        selectedAddons: [],
        activationTotal: null,
        isBillingLoading: false,
        wishlistAvailable: false,
    }),
}));
vi.mock('@/components/manage/overview/OverviewJourney', () => ({
    OverviewJourney: ({ counts, planName }: { counts: { memberCount: number }; planName: string | null }) => (
        <p data-testid="journey" data-plan={planName}>
            {counts.memberCount}
        </p>
    ),
}));
vi.mock('@/components/inviart/InviartOverviewSection', () => ({ InviartOverviewSection: () => null }));
vi.mock('@/components/manage/overview/FeedEditBannerSection', () => ({ FeedEditBannerSection: () => null }));
vi.mock('@/components/manage/ManageSkeletons', () => ({ ManageDraftOverviewSkeleton: () => null }));
vi.mock('@/components/manage/OverviewDraftPanel', () => ({
    OverviewDraftPanel: ({ themeSection, asksStartDate, asksVenue }: { themeSection?: ReactNode; asksStartDate: boolean; asksVenue: boolean }) => (
        <div data-testid="draft-panel" data-date={String(asksStartDate)} data-venue={String(asksVenue)}>
            {themeSection}
        </div>
    ),
}));
vi.mock('@/components/manage/ThemePicker', () => ({
    ThemePicker: ({ event, canWrite }: { event: EventDetailResponseDto; canWrite: boolean }) => (
        <p data-testid="theme-picker">
            {event.id}:{String(canWrite)}
        </p>
    ),
}));

const schedule = { startAt: '2026-11-01T10:00:00Z', endAt: null, projectedCoverage: null } as unknown as EventScheduleDto;

function renderOverview(status: EventStatus, capabilities?: EventCapabilitiesDto, eventUsage: EventUsageResponseDto | null = null) {
    const event = { id: 'e1', status, deletedAt: null, modules: [], capabilities } as unknown as EventDetailResponseDto;
    render(
        <OverviewTab
            event={event}
            memberCount={0}
            seatsClaimed={null}
            eventUsage={eventUsage}
            planTiers={[]}
            paidServices={[]}
            modules={[]}
            eventModules={[]}
            eventId="e1"
            eventTitle="Baptism"
            eventType="BAPTISM"
            eventStatus={status}
            schedule={schedule}
            cancelledCheckout={false}
            canPurchase
        />,
    );
}

afterEach(cleanup);

describe('OverviewTab', () => {
    it("offers the theme picker on a draft's overview, editable", () => {
        renderOverview('DRAFT');
        expect(screen.getByTestId('draft-panel')).toContainElement(screen.getByTestId('theme-picker'));
        expect(screen.getByTestId('theme-picker')).toHaveTextContent('e1:true');
    });

    it("leaves an active event's picker to the settings tab", () => {
        renderOverview('ACTIVE');
        expect(screen.queryByTestId('theme-picker')).toBeNull();
    });

    it('shows the journey on a live event', () => {
        renderOverview('ACTIVE');
        expect(screen.getByTestId('journey')).toBeInTheDocument();
    });

    it('keeps the draft panel for a draft', () => {
        renderOverview('DRAFT');
        expect(screen.queryByTestId('journey')).toBeNull();
        expect(screen.getByTestId('draft-panel')).toBeInTheDocument();
    });

    it('asks a draft for the date and place its modules need', () => {
        const asks = (moduleKeys: string[]) => {
            cleanup();
            renderOverview('DRAFT', capabilitiesOf(moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true }))));
            const { date, venue } = screen.getByTestId('draft-panel').dataset;
            return { date, venue };
        };
        expect(asks(['posts', 'gallery'])).toEqual({ date: 'true', venue: 'true' });
        expect(asks(['save_my_date'])).toEqual({ date: 'true', venue: 'false' });
        expect(asks(['save_my_date', 'gallery'])).toEqual({ date: 'true', venue: 'false' });
        expect(asks(['gallery'])).toEqual({ date: 'false', venue: 'false' });
    });

    it("names a live event's plan after it left the public list", () => {
        renderOverview('ACTIVE', undefined, { planTier: 'STORY', planTierName: 'Story', memberCount: 0 } as EventUsageResponseDto);
        expect(screen.getByTestId('journey').dataset.plan).toBe('Story');
    });

    it('names no plan, rather than its code, while the backend sends no name', () => {
        renderOverview('ACTIVE', undefined, { planTier: 'STORY', memberCount: 0 } as EventUsageResponseDto);
        expect(screen.getByTestId('journey').dataset.plan).toBeUndefined();
    });
});
