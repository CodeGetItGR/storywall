import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, fn, screen, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyHostMember, storyPhotos } from '@/.storybook/fixtures';
import { goToSetupStep, mockSetup, pressSetup, SavedInvitation, setupCeremony, setupEvent, setupReception, SLOW } from '@/.storybook/invitationSetup';
import { DARK_THEME, LIGHT_THEME, type ReadyTheme } from '@/.storybook/readyInvitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import type { EventDetailResponseDto } from '@/lib/api/types';

const EVENT = setupEvent();
const WITH_RECEPTION = setupEvent({ sessions: [setupCeremony, setupReception] });
const WITH_PHOTO = setupEvent({ sessions: [setupCeremony, setupReception], coverMedia: storyPhotos[0] });

type InvitationSetupStoryProps = { event: EventDetailResponseDto; theme: ReadyTheme; onClose: () => void };

function InvitationSetupStory({ event, theme, onClose }: InvitationSetupStoryProps) {
    return (
        <SavedInvitation event={event} theme={theme}>
            <InvitationSetup event={event} hasSwitch onClose={onClose} />
        </SavedInvitation>
    );
}

const meta = {
    title: 'Feed/Setup/InvitationSetup',
    component: InvitationSetupStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: EVENT, member: storyHostMember } },
    args: { event: EVENT, theme: LIGHT_THEME, onClose: fn() },
    beforeEach({ msw, args }) {
        mockSetup(msw, args.event, args.event.sessions, args.theme);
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
        const picture = await within(await waitForOpen('dialog')).findByRole('region', { name: copyFor(globals).InvitationEditor.preview }, SLOW);
        await waitFor(() => expect(picture.clientHeight).toBeGreaterThan(0), SLOW);
    },
};

// Step 1 on a wedding that has its cover photo: in the theme's frame.
export const NamesWithPhoto: Story = {
    args: { event: WITH_PHOTO },
    parameters: { app: { event: WITH_PHOTO, member: storyHostMember } },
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

// The same step on a dark theme.
export const PlaceOnDark: Story = {
    args: { event: WITH_RECEPTION, theme: DARK_THEME },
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
        await screen.findByText(copy.deleteReception.title, {}, SLOW);
    },
};

// Step 3: no cover photo yet.
export const Photo: Story = {
    play: async ({ globals }) => goToSetupStep(globals, 2),
};

// The same step with a photo: it moves and zooms in the theme's frame.
export const PhotoToMove: Story = {
    args: { event: WITH_PHOTO },
    parameters: { app: { event: WITH_PHOTO, member: storyHostMember } },
    play: async ({ globals }) => {
        await goToSetupStep(globals, 2);
        await screen.findByRole('button', { name: copyFor(globals).InvitationEditor.photos.move }, SLOW);
    },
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

// The whole invitation on a dark theme, with a cover photo.
export const PreviewOnDark: Story = {
    args: { event: WITH_PHOTO, theme: DARK_THEME },
    parameters: { app: { event: WITH_PHOTO, member: storyHostMember } },
    play: async ({ globals }) => pressSetup(copyFor(globals).InvitationEditor.preview),
};

// After the last step.
export const Ready: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals);
        await goToSetupStep(globals, 4);
        await pressSetup(copy.CreateEventPage.wizard.plan.continue);
        await screen.findByText(copy.InvitationSetup.ready, {}, SLOW);
    },
};
