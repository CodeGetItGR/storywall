import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK, VARIED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { BowOpening } from '@/components/openings/BowOpening';

const meta = {
    title: 'Feed/Openings/Bow',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: BowOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The bow has untied and the ribbon slides off.
export const RibbonLeaves: Story = { args: { at: 1150 } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };

// The title over a picture with very dark and very light parts: the glow behind the letters makes it read.
export const VariedPicture: Story = { args: { look: VARIED_LOOK } };
