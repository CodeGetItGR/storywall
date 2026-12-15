import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { AppShell } from '@/components/layout/AppShell';

function SamplePage() {
    return (
        <div className="mx-auto w-full max-w-2xl px-4 py-6">
            <h1 className="text-2xl font-semibold text-ink">Eleni &amp; Nikos</h1>
            <p className="mt-2 text-sm text-ink-muted">Page content goes here.</p>
        </div>
    );
}

// A page taller than the screen whose last control is a button, as on a guest's Wishbook.
function LongPage() {
    return (
        <div className="mx-auto w-full max-w-2xl px-4 py-6">
            <h1 className="text-2xl font-semibold text-ink">Eleni &amp; Nikos</h1>
            <div className="mt-4 h-[52rem] rounded-xl bg-surface-muted" />
            <button type="button" className="mt-4 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white">
                Eleni &amp; Nikos
            </button>
        </div>
    );
}

// The signed-in frame: the desktop rail, the page, and the mobile tab bar.
const meta = {
    title: 'Layout/AppShell',
    component: AppShell,
    args: { children: <SamplePage /> },
    parameters: {
        layout: 'fullscreen',
        nextjs: { navigation: { pathname: '/events/evt-story/feed' } },
    },
    decorators: [
        withAppContext,
        (Story) => (
            <div className="h-screen">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedIn: Story = {};

// KAN-320: scrolled to the end of an event page, the last control sits fully above the phone bar and its raised +.
// The room also grows by the phone's home indicator (--tab-bar-h).
export const EventPageEndClearsBar: Story = {
    args: { children: <LongPage /> },
    parameters: { nextjs: { navigation: { pathname: '/events/evt-story/tools/wishbook' } } },
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const last = await canvas.findByRole('button', { name: 'Eleni & Nikos' });
        // The bar's raised + (its name depends on the language).
        const plus = await waitFor(() => {
            const button = canvasElement.querySelector<HTMLElement>('nav button.size-14');
            if (!button) throw new Error('no + yet');
            return button;
        });
        const main = canvasElement.querySelector('main') as HTMLElement;
        main.scrollTop = main.scrollHeight;
        await waitFor(() => expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(plus.getBoundingClientRect().top));
    },
};

// Account pages keep no room for the tab bar.
export const AccountPage: Story = {
    parameters: { nextjs: { navigation: { pathname: '/home' } } },
};

export const CheckingSession: Story = {
    parameters: { app: { isBootstrapping: true } },
};

export const SessionUnavailable: Story = {
    parameters: { app: { isBootstrapping: true, isSessionUnavailable: true } },
};
