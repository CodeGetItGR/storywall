import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FeedPricedExtraRows } from '@/components/feed/edit/FeedPricedExtraRows';
import { type PricedExtrasSource, usePricedExtras } from '@/hooks/usePricedExtras';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import { defaultFeedLayout } from '@/lib/feedLayout';

const PAGE = defaultFeedLayout();
const trial = (extras: ('qr' | 'socialFeed')[]): PricedExtrasSource => ({ kind: 'trial', plans: COMBINATION_PLANS, extras, setExtras: fn() });

// The rows with the app's own names and prices.
function Rows({ source }: { source: PricedExtrasSource }) {
    const { items, onPick } = usePricedExtras(source, PAGE, fn());
    return <FeedPricedExtraRows items={items} onPick={onPick} />;
}

const meta = {
    title: 'Feed/Edit/FeedPricedExtraRows',
    component: Rows,
    args: { source: trial([]) },
    decorators: [
        (Story) => (
            <div className="max-w-md bg-white p-5">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof Rows>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Offered: Story = { tags: ['visual-desktop-only'] };
export const Picked: Story = { tags: ['visual-desktop-only'], args: { source: trial(['qr']) } };

// Social Feed brings QR photos, and the guest book can still be added. At 320 px.
export const IncludedNarrow: Story = {
    tags: ['visual-mobile-only'],
    args: { source: trial(['socialFeed']) },
    decorators: [
        (Story) => (
            <div className="w-[320px]">
                <Story />
            </div>
        ),
    ],
};

// A paid event: each row opens its payment.
export const PaidEvent: Story = {
    tags: ['visual-desktop-only'],
    args: {
        source: {
            kind: 'paid',
            eventId: 'e1',
            offers: [
                { id: 'wishbook', amountMinor: 3400, currency: 'EUR', planCode: 'WEDDING_INVITATION_BOOK', optionId: 'o1' },
                { id: 'socialFeed', amountMinor: 6400, currency: 'EUR', planCode: 'WEDDING_ALL_100', optionId: 'o2' },
            ],
        },
    },
};
