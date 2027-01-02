import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BillingUpgradeSection } from '@/components/manage/billing/BillingUpgradeSection';
import type { BillingUpgradeTarget } from '@/hooks/useEventBillingPanel';
import { TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import messages from '@/messages/en.json';

vi.mock('@/components/incident/IncidentPausedNote', () => ({ IncidentPausedNote: () => null }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (key: string) => ({ name: key }) }));

afterEach(cleanup);

const planOf = (code: string) => TABLE_PLANS.find((plan) => plan.code === code)!;
const target = (code: string, payableAmountMinor: number): BillingUpgradeTarget =>
    ({
        entry: {
            planTierCode: code,
            planTierName: code,
            currency: 'EUR',
            options: [{ coverageOptionId: `${code}-12`, months: 12, monthsAdded: 0, gapAmountMinor: payableAmountMinor, payableAmountMinor }],
        },
        plan: planOf(code),
    }) as unknown as BillingUpgradeTarget;

function open(targets: BillingUpgradeTarget[]) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <BillingUpgradeSection eventId="e1" targets={targets} currentPlan={planOf('WEDDING_FEED_100')} extraStorageBytes={0} />
        </NextIntlClientProvider>,
    );
}
const card = (name: string) => within(screen.getByRole('heading', { level: 3, name }).closest('li')!);
const { products } = messages.PlanNames;

describe('BillingUpgradeSection', () => {
    it('is one card a product, whose price and button follow the number of guests', () => {
        open([target('WEDDING_FEED_200', 3000), target('WEDDING_FEED_300', 6000), target('WEDDING_ALL_100', 5000), target('WEDDING_ALL_200', 8000)]);
        expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([products.FEED, products.ALL]);
        const feed = card(products.FEED);
        expect(feed.getByText('€30.00 now')).toBeInTheDocument();
        fireEvent.change(feed.getByRole('slider'), { target: { value: '1' } });
        expect(feed.getByText('€60.00 now')).toBeInTheDocument();
        expect(feed.getByRole('link').getAttribute('href')).toContain('WEDDING_FEED_300');
        // The other card stays where it was, and the guests are said once.
        expect(card(products.ALL).getByRole('slider')).toHaveAttribute('aria-valuetext', 'Up to 100 guests');
        expect(screen.queryByText(/members/)).toBeNull();
    });

    it('has no slider for the last number of guests, and says it on the card', () => {
        open([target('WEDDING_FEED_300', 6000)]);
        expect(screen.queryByRole('slider')).toBeNull();
        expect(screen.getByText(/300 members/)).toBeInTheDocument();
    });
});
