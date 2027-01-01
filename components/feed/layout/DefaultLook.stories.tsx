import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyHostMember, storyMember, storyPhotos } from '@/.storybook/fixtures';
import { ReadyPage, readyWedding } from '@/.storybook/readyInvitation';
import type { EventDetailResponseDto } from '@/lib/api/types';

// A new event's invitation while the host has picked no theme (KAN-346): one look for each kind of event.

const wedding = readyWedding({ coverMedia: null });
const host = (event: EventDetailResponseDto) => ({ app: { event, member: storyHostMember } });
const guest = (event: EventDetailResponseDto) => ({ app: { event, member: storyMember() } });

const baptism = readyWedding({ coverMedia: null, eventType: 'BAPTISM', title: 'Βάπτιση Αλέξανδρου' });
const birthday = readyWedding({ coverMedia: null, eventType: 'BIRTHDAY', title: 'Γενέθλια Ελένης' });
const graduation = readyWedding({ coverMedia: null, eventType: 'GRADUATION', title: 'Αποφοίτηση Νίκου' });
const babyShower = readyWedding({ coverMedia: null, eventType: 'BABY_SHOWER', title: 'Baby shower Κατερίνας' });
const genderReveal = readyWedding({ coverMedia: null, eventType: 'GENDER_REVEAL', title: 'Αγόρι ή κορίτσι;' });
const party = readyWedding({ coverMedia: null, eventType: 'PRIVATE_PARTY', title: 'Καλοκαιρινό πάρτι' });
const withPhoto = readyWedding({ coverMedia: storyPhotos[0] });

const meta = {
    title: 'Feed/Layout/DefaultLook',
    component: ReadyPage,
    args: { theme: null, event: wedding },
    parameters: { layout: 'fullscreen', ...host(wedding) },
    decorators: [withAppContext],
} satisfies Meta<typeof ReadyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// The host of a wedding, before adding anything.
export const Wedding: Story = {};

export const Baptism: Story = { tags: ['visual-mobile-only'], args: { event: baptism }, parameters: host(baptism) };

export const Birthday: Story = { tags: ['visual-mobile-only'], args: { event: birthday }, parameters: host(birthday) };

export const Graduation: Story = { tags: ['visual-mobile-only'], args: { event: graduation }, parameters: host(graduation) };

export const BabyShower: Story = { tags: ['visual-mobile-only'], args: { event: babyShower }, parameters: host(babyShower) };

export const GenderReveal: Story = { tags: ['visual-mobile-only'], args: { event: genderReveal }, parameters: host(genderReveal) };

// Private parties, social events and reunions share the evening.
export const Evening: Story = { tags: ['visual-mobile-only'], args: { event: party }, parameters: host(party) };

// The event's cover photo takes the painted view's place.
export const WithCoverPhoto: Story = { args: { event: withPhoto, written: true }, parameters: guest(withPhoto) };

// A guest, before the host has written anything.
export const Guest: Story = { tags: ['visual-mobile-only'], parameters: guest(wedding) };

// The host's Edit pencil and the switch lie over the top of the cover: over the page's own colour here.
export const CoverRow: Story = { args: { only: 'feedCover', coverRow: true } };

// Social Feed keeps its own look.
export const SocialFeed: Story = { tags: ['visual-mobile-only'], args: { mode: 'feed' } };

// So does the invitation of an event from before the finished look.
export const OlderEvent: Story = { tags: ['visual-mobile-only'], args: { older: 'saved' } };
