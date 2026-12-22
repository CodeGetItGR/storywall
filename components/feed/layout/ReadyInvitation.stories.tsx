import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyMember } from '@/.storybook/fixtures';
import { DARK_THEME, LIGHT_THEME, ReadyPage, readyWedding } from '@/.storybook/readyInvitation';

// A new event's invitation right after the host picks a theme (docs/superpowers/specs/2026-12-22-finished-look-design.md).

const event = readyWedding();
const asGuest = { app: { event, member: storyMember() } };

const meta = {
    title: 'Feed/Layout/ReadyInvitation',
    component: ReadyPage,
    args: { theme: LIGHT_THEME, event },
    parameters: { layout: 'fullscreen', app: { event, member: storyHostMember } },
    decorators: [withAppContext],
} satisfies Meta<typeof ReadyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// The host, before writing anything: an example in every empty field, and empty frames.
export const LightHost: Story = {};

// A guest, before the host has written anything: the event's own details and the general text.
export const LightGuest: Story = { tags: ['visual-mobile-only'], parameters: asGuest };

// A guest, once the host has filled it in.
export const LightWritten: Story = { args: { written: true }, parameters: asGuest };

export const DarkHost: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME } };

export const DarkWritten: Story = { args: { theme: DARK_THEME, written: true }, parameters: asGuest };

// The theme's frame before the event has a cover photo.
export const WithoutCoverPhoto: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, event: readyWedding({ coverMedia: null }) } };

// Social Feed keeps the page's own background.
export const SocialFeed: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, mode: 'feed' } };

// The same layout on an event from before the finished look.
export const OlderEvent: Story = { tags: ['visual-mobile-only'], args: { written: true, older: true }, parameters: asGuest };
