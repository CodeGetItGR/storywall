import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { userEvent, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { asGuest, asHost, sampleReplies } from '@/.storybook/siteScreens/sampleEvent';
import { SAMPLE_TEXT } from '@/.storybook/siteScreens/sampleText';
import { localeOf, markScrollStop, SiteScreen, withLocalizedApp } from '@/.storybook/siteScreens/screen';
import RsvpSubmitBoundary from '@/app/(main)/(app)/(event)/events/[eventId]/tools/rsvp/submit/RsvpSubmitBoundary';
import { ManageScreen } from '@/components/manage/ManageScreen';
import { RsvpReportScreen } from '@/components/manage/rsvp/RsvpReportScreen';
import { EventRouteGate } from '@/components/routing/EventRouteGate';

// The RSVP screens of the landing pages: what a guest answers, and what the couple sees.

// A busy computer can take longer than the usual second to answer.
const SLOW = { timeout: 10_000 };

const MANAGE_PATH = '/events/evt-story/manage';

const FormScreen = () => (
    <SiteScreen phone>
        <RsvpSubmitBoundary />
    </SiteScreen>
);

const RepliesScreen = () => (
    <SiteScreen>
        <EventRouteGate requireHost>
            <ManageScreen />
        </EventRouteGate>
    </SiteScreen>
);

const GuestListScreen = () => (
    <SiteScreen>
        <EventRouteGate requireHost>
            <RsvpReportScreen reportType="FULL_LIST" />
        </EventRouteGate>
    </SiteScreen>
);

const meta = {
    title: 'Site/Screens/RSVP',
    component: FormScreen,
    globals: { viewport: { value: 'mobile' } },
    parameters: { layout: 'fullscreen' },
    decorators: [withLocalizedApp(asHost)],
    beforeEach({ msw, globals }) {
        const { rsvps, members, report, fullList } = sampleReplies(localeOf(globals));
        msw.use(
            http.get('*/api/events/:eventId/rsvps', () => HttpResponse.json(rsvps)),
            http.get('*/api/events/:eventId/members', () => HttpResponse.json(members)),
            http.get('*/api/events/:eventId/rsvps/report', ({ request }) => HttpResponse.json(request.url.includes('FULL_LIST') ? fullList : report)),
        );
    },
} satisfies Meta<typeof FormScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

// A guest who comes with one more adult, to everything, and leaves a note.
export const Form: Story = {
    tags: ['visual-mobile-only'],
    decorators: [withLocalizedApp(asGuest)],
    parameters: { nextjs: { navigation: { pathname: '/events/evt-story/tools/rsvp/submit', query: { attending: 'attending' } } } },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        const [moreAdults] = await canvas.findAllByRole('button', { name: '+' }, SLOW);
        await userEvent.click(moreAdults);
        for (const yes of canvas.getAllByRole('button', { name: copyFor(globals).Common.yes, pressed: false })) {
            await userEvent.click(yes);
        }
        const note = canvas.getByRole('textbox');
        await userEvent.type(note, SAMPLE_TEXT[localeOf(globals)].replies.wrote[2][1]);
        note.blur();
    },
};

// The couple's RSVP page: the numbers, then who answered.
export const Replies: Story = {
    tags: ['visual-mobile-only'],
    render: () => <RepliesScreen />,
    parameters: { nextjs: { navigation: { pathname: MANAGE_PATH, query: { tab: 'rsvp' } } } },
    play: async ({ canvasElement, globals }) => {
        const t = copyFor(globals).ManagePage;
        const canvas = within(canvasElement);
        markScrollStop(await canvas.findByText(t.rsvpStats.responses, {}, SLOW), 'numbers');
        markScrollStop(await canvas.findByRole('heading', { name: t.rsvpGuests.title }, SLOW), 'guests');
    },
};

// The guest list the couple prints or saves as a PDF.
export const GuestList: Story = {
    tags: ['visual-mobile-only'],
    render: () => <GuestListScreen />,
    parameters: { nextjs: { navigation: { pathname: `${MANAGE_PATH}/rsvp/reports/FULL_LIST` } } },
};
