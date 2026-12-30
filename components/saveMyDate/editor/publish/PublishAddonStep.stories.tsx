import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import {
    storyAddonStepCheckout,
    storyAddonStepReady,
    storyDraftActivationItems,
    storyRsvpAddon,
    storySaveMyDateAddon,
} from '@/.storybook/featureAddons';
import { PublishAddonStep } from '@/components/saveMyDate/editor/publish/PublishAddonStep';

// Publish on an event whose plan lacks the invitation but sells it as an add-on (KAN-82).
const meta = {
    title: 'SaveMyDate/Editor/Publish/PublishAddonStep',
    component: PublishAddonStep,
    decorators: [
        (Story) => (
            <div className="max-w-md bg-white p-5 text-sm text-ink">
                <Story />
            </div>
        ),
        withAppContext,
    ],
    args: { checkout: storyAddonStepCheckout(), onCancel: fn() },
} satisfies Meta<typeof PublishAddonStep>;

export default meta;
type Story = StoryObj<typeof meta>;

// The invitation is always included, and RSVP comes with it.
export const Default: Story = {
    play: async ({ args, canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('heading', { name: copy.addOnTitle })).toBeVisible();
        await expect(canvas.getByRole('checkbox', { name: new RegExp(storySaveMyDateAddon.name) })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: copy.continueToPayment })).toBeDisabled();
        await userEvent.click(canvas.getByRole('button', { name: copy.cancel }));
        await expect(args.onCancel).toHaveBeenCalledOnce();
    },
};

// The boxes checked: ready to pay.
export const Ready: Story = {
    args: { checkout: storyAddonStepReady() },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('button', { name: copyFor(globals).InvitationEditor.continueToPayment })).toBeEnabled();
    },
};

const draftStep = {
    mode: 'draft',
    saveMyDate: { service: storySaveMyDateAddon, added: false },
    draftRsvp: storyRsvpAddon,
} as const;

// A draft event pays with its plan: the plan and its other add-ons come first, and the total is the whole first payment.
export const Draft: Story = {
    args: {
        checkout: storyAddonStepCheckout({ step: draftStep, draftItems: storyDraftActivationItems(), totalMinor: 14_400 }),
    },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText(new RegExp(copyFor(globals).PriceBreakdown.items.activation.replace('{plan}', 'Lite')))).toBeVisible();
        await expect(canvas.getByText(copyFor(globals).CheckoutReviewPage.withdrawalTerms.body)).toBeVisible();
    },
};

// The total waits for the draft's price, and payment with it.
export const DraftPricing: Story = {
    args: { checkout: storyAddonStepReady({ step: draftStep, totalMinor: null, canSubmit: false }) },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        const totalPrefix = copyFor(globals).EventAddonsSettingsPage.features.total.split('{')[0];
        await expect(canvas.queryByText((text) => text.startsWith(totalPrefix))).toBeNull();
        await expect(canvas.getByRole('button', { name: copyFor(globals).InvitationEditor.continueToPayment })).toBeDisabled();
    },
};

// The payment page is opening.
export const Paying: Story = { args: { checkout: storyAddonStepReady({ canSubmit: false, isPending: true }) } };

// The server refused.
export const Refused: Story = { args: { checkout: storyAddonStepReady({ error: 'This feature is already on your event.' }) } };

// On a phone.
export const Phone: Story = {
    args: { checkout: storyAddonStepReady() },
    globals: { viewport: { value: 'mobile' } },
};
