import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FEED_VENDORS } from '@/components/feed/modules/feedVendorsFixtures';
import { FeedVendorSheet } from '@/components/feed/modules/FeedVendorSheet';

const meta = {
    title: 'Feed/Modules/FeedVendorSheet',
    component: FeedVendorSheet,
    args: { vendor: FEED_VENDORS[0], onClose: fn(), onOpenLink: fn(), onAsk: fn() },
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FeedVendorSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

// An approved partner: the Vendors page's card with their links, phone, email and Ask about my date.
export const Partner: Story = {};

// A vendor with an Instagram link only.
export const Vendor: Story = { args: { vendor: FEED_VENDORS[1] } };
