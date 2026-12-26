import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BusinessInsightsSection } from '@/components/business/BusinessInsightsSection';
import type { BusinessOverviewDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

vi.mock('@/components/business/BusinessTrendChart', () => ({ BusinessTrendChart: () => <div data-testid="trend" /> }));

const VENDOR: BusinessOverviewDto = { partner: false, showPartnerPrompt: true, vendorType: 'MUSIC', totals: { events: 3, guests: 120, listTaps: 4 } };
const PARTNER: BusinessOverviewDto = {
    partner: true,
    showPartnerPrompt: false,
    vendorType: 'PHOTOGRAPHER',
    totals: { events: 3, guests: 120, listTaps: 4, proViews: 900, postViewers: 60, cardTaps: 12 },
    trend: [{ month: '2026-11', views: 20 }],
};

function renderSection(overview: BusinessOverviewDto) {
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <BusinessInsightsSection overview={overview} title="Full reach report" />
        </NextIntlClientProvider>,
    );
}

describe('BusinessInsightsSection', () => {
    afterEach(cleanup);

    it('shows a vendor three counts under the title it is given', () => {
        renderSection(VENDOR);
        expect(screen.getByRole('heading', { name: 'Full reach report' })).toBeInTheDocument();
        expect(screen.getByText('Events')).toBeInTheDocument();
        expect(screen.getByText('Guests')).toBeInTheDocument();
        expect(screen.getByText('Profile taps')).toBeInTheDocument();
        expect(screen.queryByText('Photo and video views')).not.toBeInTheDocument();
        expect(screen.queryByTestId('trend')).not.toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('shows a partner every count and the chart', () => {
        renderSection(PARTNER);
        expect(screen.getByText('Photo and video views')).toBeInTheDocument();
        expect(screen.getByText('Post viewers')).toBeInTheDocument();
        expect(screen.getByText('Feed card taps')).toBeInTheDocument();
        expect(screen.getByText('900')).toBeInTheDocument();
        expect(screen.getByTestId('trend')).toBeInTheDocument();
    });

    it('shows an empty state instead of zeros and a flat chart', () => {
        renderSection({
            ...PARTNER,
            totals: { events: 0, guests: 0, listTaps: 0, proViews: 0, postViewers: 0, cardTaps: 0 },
            trend: [
                { month: '2026-10', views: 0 },
                { month: '2026-11', views: 0 },
            ],
        });
        expect(screen.getByText('No numbers yet')).toBeInTheDocument();
        expect(screen.getByText('Your numbers show up here once guests see you at an event.')).toBeInTheDocument();
        expect(screen.queryByText('Events')).not.toBeInTheDocument();
        expect(screen.queryByTestId('trend')).not.toBeInTheDocument();
    });
});
