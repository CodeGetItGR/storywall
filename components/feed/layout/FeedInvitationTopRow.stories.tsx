import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { FeedEditPencil } from '@/components/feed/edit/FeedEditPencil';
import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { InstallAppBanner } from '@/components/pwa/InstallAppBanner';
import { INSTALL_BANNER_DISMISSED_KEY, startPwaInstallListening } from '@/lib/pwaInstall';

const noop = () => undefined;

const meta = {
    title: 'Feed/Layout/FeedInvitationTopRow',
    component: FeedInvitationTopRow,
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            // Stands in for the cover the row lies over.
            <div className="relative mx-auto h-64 max-w-2xl bg-surface-muted">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedInvitationTopRow>;

export default meta;
type Story = StoryObj<typeof meta>;

// A host: the pencil on the left (desktop only), the switch on the right.
export const PencilAndSwitch: Story = {
    args: { pencil: <FeedEditPencil onClick={fn()} />, modeSwitch: <FeedModeSwitch mode="invitation" onSelect={noop} /> },
};

// A guest: the switch alone.
export const SwitchOnly: Story = {
    args: { pencil: null, modeSwitch: <FeedModeSwitch mode="invitation" onSelect={noop} /> },
};

// A host on an invitation-only event: the pencil alone on desktop, no row on phones.
export const PencilOnly: Story = {
    args: { pencil: <FeedEditPencil onClick={fn()} />, modeSwitch: null },
};

// A browser that offers to install the app: the offer takes what the switch leaves, without its name on a phone.
export const InstallAndSwitch: Story = {
    args: { ...SwitchOnly.args, install: <InstallAppBanner inRow /> },
    beforeEach: () => {
        window.localStorage.removeItem(INSTALL_BANNER_DISMISSED_KEY);
        const stop = startPwaInstallListening();
        window.dispatchEvent(new Event('beforeinstallprompt'));
        return stop;
    },
};
