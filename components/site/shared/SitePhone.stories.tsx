import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SitePhone } from '@/components/site/shared/SitePhone';

const meta = {
    title: 'Site/Shared/Phone',
    component: SitePhone,
    args: { alt: 'Social Feed', screen: { src: '/landing/sw-phone-feed.webp', width: 451, height: 2048 } },
    parameters: { layout: 'centered' },
} satisfies Meta<typeof SitePhone>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Larger: Story = { args: { className: 'w-80', sizes: '320px' } };
