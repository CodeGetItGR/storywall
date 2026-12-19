import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { CampaignDailyChart } from '@/components/admin/campaigns/CampaignDailyChart';
import { campaignDailyRowsByMeasure } from '@/lib/campaignCompare';
import messages from '@/messages/en.json';

const rows = campaignDailyRowsByMeasure(
    [
        { date: '2026-11-01', visitors: 4, sales: 1 },
        { date: '2026-11-02', visitors: 6, sales: 0 },
    ],
    [],
);

function renderChart() {
    return render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="UTC">
            <CampaignDailyChart rows={rows} hasPrevious={false} />
        </NextIntlClientProvider>,
    );
}

describe('CampaignDailyChart', () => {
    afterEach(cleanup);

    it('shows visitors by visit date first', () => {
        renderChart();

        expect(screen.getByRole('heading', { name: 'Visitors over time' })).toBeInTheDocument();
        expect(screen.getByText('By visit date')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Visitors' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('switches to sales by payment date', () => {
        renderChart();

        fireEvent.click(screen.getByRole('button', { name: 'Sales' }));

        expect(screen.getByRole('heading', { name: 'Sales over time' })).toBeInTheDocument();
        expect(screen.getByText('By payment date')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: 'Sales over time' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sales' })).toHaveAttribute('aria-pressed', 'true');
    });
});
