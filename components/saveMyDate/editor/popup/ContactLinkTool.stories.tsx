import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FaInstagram } from 'react-icons/fa6';
import { expect, userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { ContactLinkTool } from '@/components/saveMyDate/editor/popup/ContactLinkTool';

const noEdit = () => {};

// One contact icon with its popup, as the page draws it in edit mode (KAN-326). Edits go nowhere.
function ContactLinkToolStory() {
    return (
        <div className="smd-invitation p-6 pt-24">
            {/* Icon */}
            <ContactLinkTool target={{ sectionId: 'story-contact', key: 'instagram', value: '', label: 'Instagram' }} edit={noEdit}>
                <span className="contact-icon-link" data-empty>
                    <FaInstagram aria-hidden="true" />
                </span>
            </ContactLinkTool>
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Editor/ContactLinkTool',
    component: ContactLinkToolStory,
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ContactLinkToolStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// A tap on the icon opens the popup on its empty field.
export const Open: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Instagram' }));
        const popup = await waitForOpen('dialog');
        await expect(within(popup).getByRole('textbox')).toHaveValue('');
    },
};

// A text that is not a link: the field shows its error and the popup stays.
export const Invalid: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor.sectionSettings;
        await userEvent.click(within(canvasElement).getByRole('button', { name: 'Instagram' }));
        const popup = await waitForOpen('dialog');
        await userEvent.type(within(popup).getByRole('textbox'), 'not a link');
        await userEvent.click(within(popup).getByRole('button', { name: copy.done }));
        await expect(within(popup).getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
        await expect(popup).toBeInTheDocument();
    },
};
