import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withAdminShell } from '@/.storybook/adminShell';
import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { DesignPage } from '@/components/admin/saveMyDate/designs/DesignPage';
import { serveDesign, storyDesign, storyDraft, storyVersions } from '@/components/admin/saveMyDate/designs/designStoryData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { maskedPictures } from '@/lib/designs/feedDesign';

// The design's pictures are painted by its styles, which Storybook doesn't wait for, so they are fetched first.
async function loadPictures() {
    await Promise.all(
        Object.values(keptDesign.urls).map((url) => {
            const image = new Image();
            image.src = url;
            return image.decode();
        }),
    );
    return {};
}

const meta = {
    title: 'Admin/SaveMyDate/Designs/DesignPage',
    component: DesignPage,
    decorators: [withAdminShell],
    loaders: [loadPictures],
    args: { designId: 'design-1', still: true },
    beforeEach({ msw }) {
        msw.use(...serveDesign(storyDesign(), { events: 7, versions: storyVersions }));
    },
} satisfies Meta<typeof DesignPage>;

export default meta;
type Story = StoryObj<typeof meta>;

async function drawn(canvasElement: HTMLElement) {
    await waitFor(() => expect(canvasElement.querySelector('.dz_root')).not.toBeNull(), { timeout: 10_000 });
    await Promise.all(maskedPictures(keptDesign.pack!).map((id) => fetch(`/api/design-pictures/to-tsirko/${id}`)));
}

export const Versions: Story = {
    play: async ({ canvasElement }) => {
        await drawn(canvasElement);
    },
};

export const DesktopPreview: Story = {
    tags: ['visual-desktop-only'],
    play: async ({ canvasElement, globals }) => {
        await drawn(canvasElement);
        await userEvent.click(within(canvasElement).getByRole('button', { name: copyFor(globals).AdminPage.accounts.emails.previewDesktop }));
    },
};

// The first version of a new design: hosts can pick it from then on.
export const PublishFirst: Story = {
    beforeEach({ msw }) {
        msw.use(...serveDesign(storyDesign({ status: 'DRAFT', liveVersion: null }), { events: 0, versions: storyDraft }));
    },
    play: async ({ canvasElement, globals }) => {
        await drawn(canvasElement);
        const copy = copyFor(globals).AdminPage.invitationThemes.designs;
        await userEvent.click(within(canvasElement).getByRole('button', { name: copy.publish }));
        const dialog = within(await waitForOpen('dialog'));
        await waitFor(() => expect(dialog.getByRole('button', { name: copy.publish })).toBeEnabled());
    },
};

export const GoBack: Story = {
    play: async ({ canvasElement, globals }) => {
        await drawn(canvasElement);
        const copy = copyFor(globals).AdminPage.invitationThemes.designs;
        await userEvent.click(within(canvasElement).getByRole('button', { name: copy.goBack.replace('{number}', '1') }));
        const dialog = within(await waitForOpen('dialog'));
        await waitFor(() => expect(dialog.getByRole('button', { name: copy.publish })).toBeEnabled(), { timeout: 10_000 });
    },
};

export const NoVersions: Story = {
    beforeEach({ msw }) {
        msw.use(...serveDesign(storyDesign({ status: 'DRAFT', liveVersion: null }), { events: 0, versions: [] }));
    },
};

// The spinner turns, so the visual check skips it.
export const Loading: Story = {
    tags: ['visual-skip'],
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/admin/invitation-themes/:id', async () => {
                await delay('infinite');
                return HttpResponse.json({});
            }),
        );
    },
};

export const Failed: Story = {
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/admin/invitation-themes/:id', () => HttpResponse.json({ status: 500, errorCode: 'INTERNAL_ERROR' }, { status: 500 })),
        );
    },
};
