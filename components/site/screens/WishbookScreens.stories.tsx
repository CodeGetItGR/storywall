import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { waitFor } from 'storybook/test';

import { storyPage } from '@/.storybook/fixtures';
import { asHost, sampleWishes } from '@/.storybook/siteScreens/sampleEvent';
import { localeOf, markScrollStop, SiteScreen, withLocalizedApp } from '@/.storybook/siteScreens/screen';
import WishbookPage from '@/app/(main)/(app)/(event)/events/[eventId]/tools/wishbook/PageClient';
import type { WishbookBookDto } from '@/lib/api/types';

// The wishbook screen of the landing pages: the couple's messages, and the book made of them.

const BOOK: WishbookBookDto = {
    status: 'READY',
    requestedAt: '2026-06-15T11:00:00Z',
    finishedAt: '2026-06-15T11:01:00Z',
    pageCount: 13,
    entryCount: 20,
    byteSize: 2_400_000,
    failureCode: null,
    downloadUrl: 'https://example.com/book.pdf',
};

const WishesScreen = () => (
    <SiteScreen>
        <WishbookPage />
    </SiteScreen>
);

const meta = {
    title: 'Site/Screens/Wishbook',
    component: WishesScreen,
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen', nextjs: { navigation: { pathname: '/events/evt-story/tools/wishbook' } } },
    decorators: [withLocalizedApp(asHost)],
    beforeEach({ msw, globals }) {
        msw.use(
            http.get('*/api/events/:eventId/wishbook', () => HttpResponse.json(storyPage(sampleWishes(localeOf(globals)), 20))),
            http.get('*/api/events/:eventId/wishbook/book', () => HttpResponse.json(BOOK)),
        );
    },
} satisfies Meta<typeof WishesScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Messages: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement }) => {
        await waitFor(() => markScrollStop(canvasElement.querySelector('article'), 'messages'), { timeout: 10_000 });
    },
};
