import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyMember, storyModules } from '@/.storybook/fixtures';
import { BAPTISM_THEME, DARK_THEME, LIGHT_THEME, ReadyPage, readyWedding } from '@/.storybook/readyInvitation';

// The Gifts block on the invitation: the event's gift account in place, in the theme's colours and fonts.

const event = readyWedding({ modules: storyModules(['save_my_date', 'rsvp', 'wishlist']) });
const GIFT = {
    id: 'gift-story',
    eventId: event.id,
    iban: 'GR1601101250000000012300695',
    accountHolder: 'Μαρία Παπαδοπούλου',
    bankName: 'Εθνική Τράπεζα',
    note: 'Η παρουσία σας είναι το πιο όμορφο δώρο.',
    updatedAt: '2026-12-22T10:00:00Z',
};

const meta = {
    title: 'Feed/Layout/InvitationGifts',
    component: ReadyPage,
    args: { event, gift: GIFT, onlyTool: 'wishlist', theme: LIGHT_THEME },
    parameters: { layout: 'fullscreen', app: { event, member: storyMember() } },
    decorators: [withAppContext],
    beforeEach({ msw, args }) {
        msw.use(
            http.get('*/api/events/:id/gift-account', () =>
                args.gift ? HttpResponse.json(args.gift) : HttpResponse.json({ status: 404 }, { status: 404 }),
            ),
        );
    },
} satisfies Meta<typeof ReadyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Light: Story = {};
export const Dark: Story = { args: { theme: DARK_THEME } };
export const Painted: Story = { args: { theme: BAPTISM_THEME } };
// No theme picked: the event's default look.
export const DefaultLook: Story = { tags: ['visual-mobile-only'], args: { theme: null } };
// An event from before the finished look: the white card.
export const OlderEvent: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, older: 'saved' } };
// No account yet: the host's way to add it. Guests have no section.
export const HostWithoutAccount: Story = {
    tags: ['visual-mobile-only'],
    args: { gift: undefined },
    parameters: { app: { event, member: storyHostMember } },
};
