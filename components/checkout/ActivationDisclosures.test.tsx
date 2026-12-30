import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { ActivationDisclosures } from '@/components/checkout/ActivationDisclosures';
import type { ProjectedCoverageDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const coverage = { coverageEndsAt: '2027-12-30T10:00:00Z', hostingMonths: 12 } as ProjectedCoverageDto;

function renderLines(invitationOnly?: boolean) {
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <ActivationDisclosures projectedCoverage={coverage} invitationOnly={invitationOnly} />
        </NextIntlClientProvider>,
    );
}

describe('ActivationDisclosures', () => {
    afterEach(cleanup);

    it('says how long the photos are kept', () => {
        renderLines();
        expect(screen.getByText(/^Photos kept until/)).toBeTruthy();
        expect(screen.getByText(/how long your photos are kept/)).toBeTruthy();
    });

    it('speaks of the event, not of photos, for an invitation sold alone', () => {
        renderLines(true);
        expect(screen.getByText(/^Your event stays online until/)).toBeTruthy();
        expect(screen.getByText(/^12 months from the day you pay/)).toBeTruthy();
        expect(screen.queryByText(/photos/i)).toBeNull();
    });
});
