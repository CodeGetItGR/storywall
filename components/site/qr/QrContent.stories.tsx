import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Suspense } from 'react';

import { withAppContext } from '@/.storybook/appContext';
import { waitForAssets } from '@/.storybook/waitForAssets';
import { QrContent } from '@/components/site/qr/QrContent';
import type { Locale } from '@/i18n/config';

const meta = {
    title: 'Site/QR photos/Page',
    component: QrContent,
    decorators: [withAppContext],
    args: { eventType: null, locale: 'el' },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
    render: (_, { globals }) => (
        <Suspense>
            <QrContent eventType={null} locale={globals.locale as Locale} />
        </Suspense>
    ),
} satisfies Meta<typeof QrContent>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {
    // The visual check stops all movement, so every scene is captured finished. The page's sections come in after the first render.
    play: async ({ canvas }) => {
        await canvas.findByRole('heading', { level: 1 });
        await waitForAssets();
    },
};
