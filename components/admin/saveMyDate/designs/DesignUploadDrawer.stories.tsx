import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http, HttpResponse } from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { withAdminShell } from '@/.storybook/adminShell';
import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { brokenZip, circusZip, serveDesign, storyDesign, storyVersions } from '@/components/admin/saveMyDate/designs/designStoryData';
import { DesignUploadDrawer } from '@/components/admin/saveMyDate/designs/DesignUploadDrawer';

const meta = {
    title: 'Admin/SaveMyDate/Designs/DesignUploadDrawer',
    component: DesignUploadDrawer,
    decorators: [withAdminShell],
    args: { design: null, onCloseAction: fn(), onSavedAction: fn() },
    beforeEach({ msw }) {
        msw.use(...serveDesign(storyDesign(), { events: 0, versions: storyVersions }));
    },
} satisfies Meta<typeof DesignUploadDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

async function pick(file: File) {
    const drawer = await waitForOpen('dialog');
    await userEvent.upload(drawer.querySelector<HTMLInputElement>('input[type="file"]')!, file);
    return within(drawer);
}

export const FirstUpload: Story = {
    play: async () => {
        await waitForOpen('dialog');
    },
};

// The designer's own file, read and compiled in the browser.
export const NothingWrong: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals).AdminPage.invitationThemes.designs;
        const drawer = await pick(await circusZip());
        await drawer.findByText(copy.noProblems, {}, { timeout: 20_000 });
        await expect(drawer.getByRole('button', { name: copy.saveVersion })).toBeEnabled();
    },
};

export const Problems: Story = {
    play: async ({ globals }) => {
        const copy = copyFor(globals).AdminPage.invitationThemes.designs;
        const drawer = await pick(await brokenZip());
        await drawer.findByText(copy.problems, {}, { timeout: 10_000 });
        await expect(drawer.getByRole('button', { name: copy.saveVersion })).toBeDisabled();
    },
};

export const NotAZip: Story = {
    play: async () => {
        const drawer = await pick(new File(['a letter'], 'letter.zip', { type: 'application/zip' }));
        await drawer.findByRole('alert');
    },
};

// The next file for a design that exists. Its button spins, so the visual check skips it.
export const Uploading: Story = {
    tags: ['visual-skip'],
    args: { design: storyDesign() },
    beforeEach({ msw }) {
        msw.use(
            http.post('*/api/admin/invitation-themes/:id/assets', async () => {
                await delay('infinite');
                return HttpResponse.json({});
            }),
        );
    },
    play: async ({ globals }) => {
        const drawer = await pick(await circusZip());
        const save = drawer.getByRole('button', { name: copyFor(globals).AdminPage.invitationThemes.designs.saveVersion });
        await waitFor(() => expect(save).toBeEnabled(), { timeout: 20_000 });
        await userEvent.click(save);
        await drawer.findByRole('status');
    },
};

export const Failed: Story = {
    args: { design: storyDesign() },
    beforeEach({ msw }) {
        msw.use(http.post('*/api/admin/invitation-themes/:id/assets', () => HttpResponse.json({ errorCode: 5000 }, { status: 500 })));
    },
    play: async ({ globals }) => {
        const drawer = await pick(await circusZip());
        const save = drawer.getByRole('button', { name: copyFor(globals).AdminPage.invitationThemes.designs.saveVersion });
        await waitFor(() => expect(save).toBeEnabled(), { timeout: 20_000 });
        await userEvent.click(save);
        await drawer.findByRole('alert', {}, { timeout: 10_000 });
    },
};
