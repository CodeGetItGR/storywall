import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { DoorsOpening } from '@/components/openings/DoorsOpening';

const meta = {
    title: 'Feed/Openings/Doors',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: DoorsOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The doors on their way open, with the light behind them.
export const HalfOpen: Story = { args: { at: 900 } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };
