import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyEvent, storyHostMember, storyMedia, storyModules, storySession } from '@/.storybook/fixtures';
import SettingsTab from '@/app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab';
import type { EventCapabilitiesDto } from '@/lib/api/types';

const withoutVenue = storyEvent({
    location: { name: 'Agios Nikolaos church', address: 'Agiou Nikolaou 4, Kifisia', mapsUrl: null },
    sessions: [storySession()],
});

const withVenue = storyEvent({
    location: { name: 'Agios Nikolaos church', address: 'Agiou Nikolaou 4, Kifisia', mapsUrl: null },
    coverMedia: storyMedia('cover'),
    sessions: [
        storySession(),
        storySession({
            id: 'ses-party',
            title: 'Reception',
            isMain: false,
            isSecondary: true,
            displayOrder: 1,
            startAt: '2026-07-04T17:30:00Z',
            locationName: 'Ktima Lena',
            locationAddress: 'Marathonos 12, Pikermi',
        }),
    ],
});

const LITE: EventCapabilitiesDto = {
    kind: 'LITE',
    home: 'GALLERY',
    takesGuests: false,
    hasSchedule: false,
    showsDetailsSettings: false,
    showsShareLinks: false,
    showsGuestCode: true,
    guestCodeActions: [],
};
const lite = storyEvent({ eventType: 'BIRTHDAY', title: 'Anna turns 30', capabilities: LITE, sessions: [] });

const invitationWithGallery = storyEvent({
    location: { name: 'Agios Nikolaos church', address: 'Agiou Nikolaou 4, Kifisia', mapsUrl: null },
    capabilities: { ...LITE, showsDetailsSettings: true, showsShareLinks: true },
    modules: storyModules(['gallery', 'save_my_date']),
    sessions: [storySession()],
});

const meta = {
    title: 'Manage/Settings/SettingsTab',
    component: SettingsTab,
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-5xl p-4">
                <Story />
            </div>
        ),
        withAppContext,
    ],
    parameters: { app: { member: storyHostMember, event: withoutVenue } },
    args: { event: withoutVenue, canWrite: true },
} satisfies Meta<typeof SettingsTab>;

export default meta;
type Story = StoryObj<typeof meta>;

// A wedding with no venue yet: each part has a pencil and the venue prompt shows.
export const WeddingWithoutVenue: Story = {
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        const copy = copyFor(globals);
        await expect(canvas.getByRole('button', { name: copy.HostOnboarding.steps.details.venueAdd })).toBeVisible();
        await expect(canvas.getByRole('button', { name: copy.ManagePage.settings.coverPhoto.upload })).toBeVisible();
    },
};

// With a cover photo and the venue added: the venue row has its own pencil.
export const WeddingWithVenue: Story = {
    args: { event: withVenue },
    parameters: { app: { member: storyHostMember, event: withVenue } },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Ktima Lena')).toBeVisible();
        await expect(canvas.getByRole('button', { name: copyFor(globals).HostOnboarding.steps.details.venueEdit })).toBeVisible();
    },
};

// The title's pencil opens its editor (a sheet on phones).
export const EditingTitlePhone: Story = {
    globals: { viewport: { value: 'mobile' } },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        const copy = copyFor(globals);
        const title = copy.CreateEventPage.fieldLabels.WEDDING.title;
        await userEvent.click(canvas.getByRole('button', { name: copy.ManagePage.sessionManagement.editNamed.replace('{title}', title) }));
        // A sheet on phones, a panel on desktop: wait for the editor heading to finish sliding in.
        const heading = await within(document.body).findByRole('heading', { name: title }, { timeout: 10_000 });
        await waitFor(() => expect(heading).toBeVisible(), { timeout: 10_000 });
    },
};

// A lite event: only the cover, title and description.
export const Lite: Story = {
    args: { event: lite },
    parameters: { app: { member: storyHostMember, event: lite } },
};

// An invitation sold with a photo gallery: it opens on the photos, and has a date, a place and a venue like a full event.
export const InvitationWithGallery: Story = {
    args: { event: invitationWithGallery },
    parameters: { app: { member: storyHostMember, event: invitationWithGallery } },
    play: async ({ canvasElement, globals }) => {
        await expect(within(canvasElement).getByRole('button', { name: copyFor(globals).HostOnboarding.steps.details.venueAdd })).toBeVisible();
    },
};

// A read-only event: the notice and no pencils.
export const ReadOnly: Story = {
    args: { canWrite: false, canUploadCover: false },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText(copyFor(globals).ManagePage.settings.readOnly)).toBeVisible();
        await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    },
};
