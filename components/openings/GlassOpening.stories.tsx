import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { GlassOpening } from '@/components/openings/GlassOpening';

const meta = {
    title: 'Feed/Openings/Glass',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: GlassOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The clear part grows from the spot the guest tapped.
export const Clears: Story = { args: { at: 900, tap: { x: 0.35, y: 0.6 } } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };
