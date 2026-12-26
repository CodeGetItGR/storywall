import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { FeedEditBanner } from '@/components/manage/overview/FeedEditBanner';

const meta = {
    title: 'Manage/Overview/FeedEditBanner',
    component: FeedEditBanner,
    args: { state: 'included', href: '/events/e-1/feed?edit=blocks' },
} satisfies Meta<typeof FeedEditBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Included: Story = {};
// A wedding: the setup wizard can be opened again.
export const WithGuide: Story = { args: { setupHref: '/events/e-1/feed?setup=1' } };
export const Locked: Story = { args: { state: 'locked', href: '/events/e-1/settings/addons?add=SMD' } };
