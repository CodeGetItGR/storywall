import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyHostMember, storyMember, storyModules } from '@/.storybook/fixtures';
import { BAPTISM_THEME, DARK_THEME, LIGHT_THEME, ReadyPage, readyWedding, TWO_VENUES } from '@/.storybook/readyInvitation';

// "Made with StoryWall" inside the invitation's last section, whatever that is, on its background and in its text colour.

const event = readyWedding({ sessions: TWO_VENUES });
const baptism = readyWedding({ eventType: 'BAPTISM', title: 'Αφροδίτη', sessions: TWO_VENUES });

// The line's text and its logo's word are in the section's colour.
const readsLike =
    (color: (section: Element) => string): NonNullable<StoryObj['play']> =>
    async ({ canvasElement, globals }) => {
        const link = await within(canvasElement).findByRole('link', { name: new RegExp(copyFor(globals).FeedLayout.madeWith) });
        const section = link.closest('.section');
        await expect(section).not.toBeNull();
        await expect(getComputedStyle(link).color).toBe(color(section!));
    };

const inSectionColor = readsLike((section) => getComputedStyle(section).color);

// The line sits near the section's bottom edge, on phones too, where the bar is hidden by then (owner, 2026-12-27).
const endsClose: NonNullable<StoryObj['play']> = async (context) => {
    await inSectionColor(context);
    const link = within(context.canvasElement).getByRole('link', { name: new RegExp(copyFor(context.globals).FeedLayout.madeWith) });
    const room = link.closest('.section')!.getBoundingClientRect().bottom - link.getBoundingClientRect().bottom;
    await expect(Math.round(room)).toBe(8);
};

const meta = {
    title: 'Feed/Layout/InvitationClosingLine',
    component: ReadyPage,
    args: { event, theme: LIGHT_THEME, written: true, closingLine: true, only: 'coupleContact' },
    parameters: { layout: 'fullscreen', app: { event, member: storyMember() } },
    decorators: [withAppContext],
    play: inSectionColor,
} satisfies Meta<typeof ReadyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {};
export const Dark: Story = { args: { theme: DARK_THEME } };
// The theme's drawing over the section's bottom edge.
export const Painted: Story = {
    args: { theme: BAPTISM_THEME, event: baptism, only: 'godparents' },
    parameters: { app: { event: baptism, member: storyMember() } },
};
// RSVP last.
export const Rsvp: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, only: 'feedRsvp' } };
// A photo last: the line is on it.
export const Photo: Story = { args: { only: 'photo' }, play: readsLike(() => 'rgb(255, 255, 255)') };
// No theme picked: the event's default look.
export const DefaultLook: Story = { tags: ['visual-mobile-only'], args: { theme: null } };
// The whole invitation, with a dark section last.
export const WholeInvitation: Story = {
    tags: ['visual-mobile-only'],
    args: { only: undefined, written: false, event: readyWedding({ modules: storyModules(['save_my_date']) }) },
    play: endsClose,
};
// The host editing: the line is part of the last block, and takes no taps.
export const Editing: Story = {
    tags: ['visual-mobile-only'],
    args: { theme: DARK_THEME, editing: true },
    parameters: { app: { event, member: storyHostMember } },
};
