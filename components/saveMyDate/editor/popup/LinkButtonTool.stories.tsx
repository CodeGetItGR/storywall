import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { LinkButtonTool } from '@/components/saveMyDate/editor/popup/LinkButtonTool';
import type { EventFieldSource } from '@/lib/invitation/eventLinks';
import type { LinkButtonTarget } from '@/lib/invitation/linkButtons';

const noEdit = () => {};
const fieldLinks = { settings: '#settings', rsvp: '#rsvp', schedule: '#schedule' };

type StoryProps = { target: LinkButtonTarget; lock?: EventFieldSource | null };

// One link button with its popup, as the page draws it in edit mode (KAN-326). Edits go nowhere.
function LinkButtonToolStory({ target, lock = null }: StoryProps) {
    return (
        <div className="smd-invitation p-6 pt-24">
            {/* Button */}
            <LinkButtonTool target={target} edit={noEdit} className="smd-btn" lock={lock} fieldLinks={fieldLinks} />
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Editor/LinkButtonTool',
    component: LinkButtonToolStory,
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof LinkButtonToolStory>;

export default meta;
type Story = StoryObj<typeof meta>;

async function openPopup(canvasElement: HTMLElement, name: string) {
    await userEvent.click(within(canvasElement).getByRole('button', { name }));
    return waitForOpen('dialog');
}

// An empty website link: the button is grey and the popup shows its field.
export const Website: Story = {
    args: { target: { kind: 'stay', sectionId: 'story-stays', itemId: 'stay-1', field: 'website', value: '', label: 'Website' } },
    play: async ({ canvasElement }) => {
        const popup = await openPopup(canvasElement, 'Website');
        await expect(within(popup).getByRole('textbox')).toHaveValue('');
    },
};

// A website that is not a link: leaving the field marks it.
export const InvalidLink: Story = {
    args: { target: { kind: 'stay', sectionId: 'story-stays', itemId: 'stay-1', field: 'website', value: '', label: 'Website' } },
    play: async ({ canvasElement }) => {
        const field = within(await openPopup(canvasElement, 'Website')).getByRole('textbox');
        fireEvent.change(field, { target: { value: 'not a link' } });
        await waitFor(() => expect(field).toHaveValue('not a link'));
        // Leaving the field checks the link; a capture's page may not have focus to move.
        fireEvent.focusOut(field);
        await waitFor(() => expect(field).toHaveAttribute('aria-invalid', 'true'));
    },
};

// A map link that is filled in: the field shows it, with the map hint under it.
export const MapLink: Story = {
    args: { target: { kind: 'place', sectionId: 'story-places', field: 'ceremonyMap', value: 'https://maps.app.goo.gl/abc', label: 'Map' } },
    play: async ({ canvasElement }) => {
        const popup = await openPopup(canvasElement, 'Map');
        await expect(within(popup).getByRole('textbox')).toHaveValue('https://maps.app.goo.gl/abc');
    },
};

// A feed place: the popup has only the event note.
export const EventPlace: Story = {
    args: { target: { kind: 'eventPlace', source: 'settings', label: 'Map' } },
    play: async ({ canvasElement, globals }) => {
        const popup = within(await openPopup(canvasElement, 'Map'));
        await expect(popup.queryByRole('textbox')).toBeNull();
        await expect(popup.getByRole('link', { name: copyFor(globals).InvitationEditor.eventLock.settings })).toHaveAttribute('href', '#settings');
    },
};

// An invitation place the event fills from its schedule: the note in place of the field.
export const LockedPlace: Story = {
    args: { target: { kind: 'place', sectionId: 'story-places', field: 'ceremonyMap', value: '', label: 'Map' }, lock: 'schedule' },
    play: async ({ canvasElement, globals }) => {
        const popup = within(await openPopup(canvasElement, 'Map'));
        await expect(popup.queryByRole('textbox')).toBeNull();
        await expect(popup.getByRole('link', { name: copyFor(globals).InvitationEditor.eventLock.schedule })).toHaveAttribute('href', '#schedule');
    },
};
