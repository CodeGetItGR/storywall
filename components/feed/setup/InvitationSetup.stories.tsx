import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, fn, screen, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyHostMember } from '@/.storybook/fixtures';
import { goToSetupStep, mockSetup, pressSetup, SavedInvitation, setupCeremony, setupEvent, setupReception } from '@/.storybook/invitationSetup';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import type { EventDetailResponseDto } from '@/lib/api/types';

const EVENT = setupEvent();
const WITH_RECEPTION = setupEvent({ sessions: [setupCeremony, setupReception] });

function InvitationSetupStory({ event, onClose }: { event: EventDetailResponseDto; onClose: () => void }) {
    return (
        <SavedInvitation event={event}>
            <InvitationSetup event={event} onClose={onClose} />
        </SavedInvitation>
    );
}

const meta = {
    title: 'Feed/Setup/InvitationSetup',
    component: InvitationSetupStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: EVENT, member: storyHostMember } },
    args: { event: EVENT, onClose: fn() },
    beforeEach({ msw, args }) {
        mockSetup(msw, args.event, args.event.sessions);
    },
    play: async () => {
        await waitForOpen('dialog');
    },
} satisfies Meta<typeof InvitationSetupStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// Step 1: the names, already on the cover, which draws on the theme's fixed page picture.
export const Names: Story = {
    play: async ({ globals }) => {
        const picture = await within(await waitForOpen('dialog')).findByRole('region', { name: copyFor(globals).InvitationEditor.preview });
        await waitFor(() => expect(picture.clientHeight).toBeGreaterThan(0));
    },
};

// Step 2 with nothing but the date: the picture says where the places go.
export const Place: Story = {
    play: async ({ globals }) => goToSetupStep(globals, 1),
};

// Step 2 with a reception already in the schedule.
export const PlaceWithReception: Story = {
    args: { event: WITH_RECEPTION },
    parameters: { app: { event: WITH_RECEPTION, member: storyHostMember } },
    play: async ({ globals }) => goToSetupStep(globals, 1),
};

// Taking off a reception the schedule already has asks first.
export const DeleteReception: Story = {
    args: { event: WITH_RECEPTION },
    parameters: { app: { event: WITH_RECEPTION, member: storyHostMember } },
    play: async ({ globals }) => {
        const copy = copyFor(globals).InvitationSetup;
        await goToSetupStep(globals, 1);
        await pressSetup(copy.receptionAsk, 'checkbox');
        await screen.findByText(copy.deleteReception.title);
    },
};

// Step 3: no cover photo yet.
export const Photo: Story = {
    play: async ({ globals }) => goToSetupStep(globals, 2),
};

// Step 4: the ready texts and the host's own.
export const Text: Story = {
    play: async ({ globals }) => goToSetupStep(globals, 3),
};

// Step 4 with no ready texts yet: the writing box alone.
export const TextNoneReady: Story = {
    beforeEach({ msw }) {
        mockSetup(msw, EVENT, EVENT.sessions);
        msw.use(http.get('*/api/invitation-texts', () => HttpResponse.json([])));
    },
    play: async ({ globals }) => goToSetupStep(globals, 3),
};

// Step 5 on a new wedding: only RSVP is on.
export const Extras: Story = {
    play: async ({ globals }) => goToSetupStep(globals, 4),
};

// The whole invitation, with only the bar left.
export const Preview: Story = {
    play: async ({ globals }) => pressSetup(copyFor(globals).InvitationEditor.preview),
};

// After the last step.
export const Ready: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals);
        await goToSetupStep(globals, 4);
        await pressSetup(copy.CreateEventPage.wizard.plan.continue);
        await screen.findByText(copy.InvitationSetup.ready);
    },
};
