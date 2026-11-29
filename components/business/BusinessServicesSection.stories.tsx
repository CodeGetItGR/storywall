import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BusinessServicesSection } from '@/components/business/BusinessServicesSection';
import type { BusinessOverviewDto } from '@/lib/api/types';
import { businessSections, businessServiceRows } from '@/lib/business';

const VENDOR: BusinessOverviewDto = { partner: false, showPartnerPrompt: true, vendorType: 'PHOTOGRAPHER', totals: { events: 4, guests: 230, listTaps: 12 } };
const PARTNER: BusinessOverviewDto = { ...VENDOR, partner: true, showPartnerPrompt: false, totals: { ...VENDOR.totals, proViews: 1840 } };

function rowsFor(overview: BusinessOverviewDto, partnerData = false) {
    return businessServiceRows(overview, {
        sections: businessSections(overview, partnerData ? ({ variant: 'FEATURE_CARD' } as never) : null),
        hasNewInquiry: partnerData,
        priceCount: partnerData ? 3 : 0,
        earnings: partnerData
            ? { state: 'ready', balances: [{ currency: 'EUR', earnedMinor: 15000, paidMinor: 3000, owedMinor: 12000 }], tierProgress: null }
            : { state: 'hidden' },
    });
}

const meta = {
    title: 'Business/BusinessServicesSection',
    component: BusinessServicesSection,
    args: {
        rows: rowsFor(VENDOR),
        showPartnerPrompt: true,
        onOpenAction: fn(),
        onBecomePartnerAction: fn(),
    },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-xl p-4">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof BusinessServicesSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// Not a partner: partner services marked, with the "Become a partner" link.
export const NotPartner: Story = {};

export const NotPartnerNoPrompt: Story = {
    args: { rows: rowsFor({ ...VENDOR, showPartnerPrompt: false }), showPartnerPrompt: false },
};

// A partner photographer with a new inquiry, prices, views, a feed card and money owed.
export const Partner: Story = {
    args: { rows: rowsFor(PARTNER, true), showPartnerPrompt: false },
};

// A planner: no print prices.
export const Planner: Story = {
    args: { rows: rowsFor({ ...VENDOR, vendorType: 'PLANNER' }) },
};
