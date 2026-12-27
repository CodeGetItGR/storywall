import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyMember, storyModules } from '@/.storybook/fixtures';
import { BAPTISM_THEME, DARK_THEME, LIGHT_THEME, ONE_VENUE, ReadyPage, readyWedding, TWO_VENUES } from '@/.storybook/readyInvitation';

// A new event's invitation right after the host picks a theme: the real Γάμος 001, Γάμος 005 or Κύκνος
// (docs/superpowers/specs/2026-12-22-finished-look-design.md).

const event = readyWedding({ sessions: TWO_VENUES });
const asGuest = { app: { event, member: storyMember() } };

const baptism = readyWedding({ eventType: 'BAPTISM', title: 'Αφροδίτη', sessions: TWO_VENUES });

const meta = {
    title: 'Feed/Layout/ReadyInvitation',
    component: ReadyPage,
    args: { theme: LIGHT_THEME, event },
    parameters: { layout: 'fullscreen', app: { event, member: storyHostMember } },
    decorators: [withAppContext],
} satisfies Meta<typeof ReadyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// The host, before writing anything: an example in every empty field, and empty frames.
export const LightHost: Story = {};

// A guest, before the host has written anything: the event's own details and the general text.
export const LightGuest: Story = { tags: ['visual-mobile-only'], parameters: asGuest };

// A guest, once the host has filled it in.
export const LightWritten: Story = { args: { written: true }, parameters: asGuest };

export const DarkHost: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME } };

// The same guest on a theme with drawings of its own: a section with nothing but one stays hidden.
export const DarkGuest: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME }, parameters: asGuest };

export const DarkWritten: Story = { args: { theme: DARK_THEME, written: true }, parameters: asGuest };

// A host whose Vendors block has none listed yet: no band between Playlist and Contact, whose backgrounds take turns without it.
const withVendors = readyWedding({
    sessions: TWO_VENUES,
    modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'vendors', 'playlist']),
});
export const NoVendorsListed: Story = {
    tags: ['visual-mobile-only'],
    args: { theme: DARK_THEME, event: withVendors },
    parameters: { app: { event: withVendors, member: storyHostMember } },
};

// Sponsors without photos: each name has the whole row, a lone one and the last of three too.
export const OneSponsorName: Story = { args: { only: 'weddingSponsors', sponsors: ['Αλεξάνδρα Παπαδοπούλου'] }, parameters: asGuest };

export const ThreeSponsorNames: Story = {
    args: { only: 'weddingSponsors', sponsors: ['Κωνσταντίνος Οικονόμου', 'Δήμητρα Αναγνωστοπούλου', 'Αλεξάνδρα Παπαδοπούλου'] },
    parameters: asGuest,
};

// The theme's frame before the event has a cover photo.
export const WithoutCoverPhoto: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, event: readyWedding({ coverMedia: null, sessions: TWO_VENUES }) } };

// The ceremony and the reception at the same place.
export const OneVenue: Story = { tags: ['visual-mobile-only'], args: { event: readyWedding({ sessions: ONE_VENUE }) }, parameters: asGuest };

// A baptism: the parents in the theme's frames, and its drawing over the godparents.
export const BaptismHost: Story = { tags: ['visual-mobile-only'], args: { theme: BAPTISM_THEME, event: baptism } };

export const BaptismWritten: Story = { args: { theme: BAPTISM_THEME, event: baptism, written: true }, parameters: { app: { event: baptism, member: storyMember() } } };

// A guest's switch over the theme's cover: its background starts at the page's top, and the switch keeps the app's coral.
export const CoverRowGuest: Story = { args: { theme: DARK_THEME, coverRow: true }, parameters: asGuest };

// Over the plain banner of an older event, for the host: the pencil is there on desktop only.
export const CoverRowOlderEvent: Story = { args: { written: true, older: 'saved', coverRow: true } };

// Social Feed keeps the page's own background.
export const SocialFeed: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, mode: 'feed' } };

// An event from before the finished look, its theme saved back then: the page its guests know.
export const OlderEvent: Story = { tags: ['visual-mobile-only'], args: { written: true, older: 'saved' }, parameters: asGuest };

export const OlderEventDark: Story = { tags: ['visual-mobile-only'], args: { theme: DARK_THEME, written: true, older: 'saved' }, parameters: asGuest };

// The same events once the host picks the theme: its design, on the host's own sections and order.
export const OlderEventPicked: Story = { args: { written: true, older: 'picked' }, parameters: asGuest };

export const OlderEventPickedDark: Story = { args: { theme: DARK_THEME, written: true, older: 'picked' }, parameters: asGuest };

// The host editing an older event on the theme it just picked: the sections reach both edges, as on the page itself.
export const OlderEventEditing: Story = { args: { written: true, older: 'picked', editing: true } };
