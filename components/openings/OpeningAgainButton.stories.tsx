import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';

const meta = {
    title: 'Feed/Openings/Watch again',
    component: OpeningAgainButton,
    args: { onPlay: fn() },
} satisfies Meta<typeof OpeningAgainButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
