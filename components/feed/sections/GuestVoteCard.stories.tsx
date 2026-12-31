import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { GuestVoteCard } from '@/components/feed/sections/GuestVoteCard';
import type { GuestVoteViewDto } from '@/lib/api/types';

const OPEN: GuestVoteViewDto = { status: 'OPEN', closesAt: '2026-06-20T18:00:00Z', myGuess: null, tally: null };

const answers =
    (view: Partial<GuestVoteViewDto>): Story['beforeEach'] =>
    ({ msw }) => {
        msw.use(http.get('*/api/public/feed/:token/he-or-she', () => HttpResponse.json({ ...OPEN, ...view })));
    };

const meta = {
    title: 'Feed/Sections/GuestVoteCard',
    component: GuestVoteCard,
    args: { token: 'join-token', eventId: 'evt-story', eventType: 'GENDER_REVEAL' },
    // A guest with no account, outside any event of theirs.
    parameters: { layout: 'fullscreen', app: { user: null, event: null } },
    decorators: [
        withAppContext,
        (Story) => (
            <div className="mx-auto max-w-2xl py-2">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof GuestVoteCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ask: Story = { beforeEach: answers({}) };

// After a tap on Girl: the RSVP form's name field.
export const Name: Story = {
    ...Ask,
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).HeOrShePage.she }));
    },
};

// The vote stays marked, and another tap changes it.
export const Voted: Story = {
    beforeEach: answers({ myGuess: 'SHE', tally: { he: 5, she: 9 } }),
    play: async ({ canvasElement }) => {
        await within(canvasElement).findAllByText(/%/);
    },
};

export const Closed: Story = {
    ...Voted,
    beforeEach: answers({ status: 'CLOSED', closesAt: '2026-06-10T18:00:00Z', myGuess: 'SHE', tally: { he: 5, she: 9 } }),
};
