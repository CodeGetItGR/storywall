import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { userEvent, waitForElementToBeRemoved, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { STORY_EVENT_ID, storyPage } from '@/.storybook/fixtures';
import { asHost, sampleAlbum, sampleWedding } from '@/.storybook/siteScreens/sampleEvent';
import { SAMPLE_TEXT } from '@/.storybook/siteScreens/sampleText';
import { localeOf, SiteScreen, withLocalizedApp } from '@/.storybook/siteScreens/screen';
import GalleryPage from '@/app/(main)/(app)/(event)/events/[eventId]/tools/gallery/PageClient';
import QrCodeLandingBoundary from '@/app/(main)/q/[token]/QrCodeLandingBoundary';
import type { Locale } from '@/i18n/config';
import type { EventInvitationPreviewDto, QrLinkResolutionDto } from '@/lib/api/types';

// The QR Photo Upload screens of the landing pages: what a guest who scans the code gets, and the couple's album.

function codeOf(locale: Locale): QrLinkResolutionDto {
    const event = sampleWedding(locale);
    return {
        status: 'ACTIVE',
        targetType: 'EVENT_JOIN',
        guestActions: ['WISH'],
        eventId: STORY_EVENT_ID,
        eventTitle: event.title,
        eventSubtitle: null,
        coverMedia: event.coverMedia,
        theme: null,
        eventStatus: 'ACTIVE',
        inviteToken: 'inv-story',
        requiresAuth: true,
        requiresGuestKey: true,
        uploadToken: 'up-story',
        wishToken: 'join-story',
    };
}

const previewOf = (locale: Locale) =>
    ({
        inviteToken: 'inv-story',
        eventId: STORY_EVENT_ID,
        eventTitle: SAMPLE_TEXT[locale].couple,
        eventStartAt: '2027-08-07T19:00:00+03:00',
        eventEndAt: null,
        eventTimezone: 'Europe/Athens',
        eventLocationName: SAMPLE_TEXT[locale].place,
        coverMedia: null,
        theme: null,
        expired: false,
        alreadyUsed: false,
    }) as unknown as EventInvitationPreviewDto;

const CodeScreen = () => (
    <SiteScreen phone>
        <QrCodeLandingBoundary token="join-story" />
    </SiteScreen>
);

const AlbumScreen = () => (
    <SiteScreen>
        <GalleryPage />
    </SiteScreen>
);

const meta = {
    title: 'Site/Screens/Photos',
    component: CodeScreen,
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen' },
    decorators: [withLocalizedApp(() => ({ user: null, event: null, member: null }))],
    beforeEach({ msw, globals }) {
        const locale = localeOf(globals);
        msw.use(
            http.get('*/api/qr/:token', () => HttpResponse.json(codeOf(locale))),
            http.get('*/api/event-invitations/:token/preview', () => HttpResponse.json(previewOf(locale))),
            http.get('*/api/events/:eventId/media', ({ request }) =>
                HttpResponse.json(request.url.includes('PRO') ? storyPage([]) : storyPage(sampleAlbum)),
            ),
        );
    },
} satisfies Meta<typeof CodeScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// A guest without an account scans the code, and closes the tip that covers the choices for its first seconds.
export const QrChoices: Story = {
    tags: ['visual-mobile-only'],
    play: async ({ canvasElement, globals }) => {
        const tip = await within(canvasElement).findByText(copyFor(globals).QrCodePage.intro.title, {}, { timeout: 10_000 });
        await userEvent.click(tip);
        await waitForElementToBeRemoved(tip, { timeout: 10_000 });
    },
};

// They chose to upload photos.
export const QrUpload: Story = {
    tags: ['visual-mobile-only'],
    parameters: { nextjs: { navigation: { query: { choice: 'upload' } } } },
};

// The couple's album.
export const Gallery: Story = {
    tags: ['visual-mobile-only'],
    render: () => <AlbumScreen />,
    decorators: [withLocalizedApp(asHost)],
    parameters: { nextjs: { navigation: { pathname: '/events/evt-story/tools/gallery' } } },
};
