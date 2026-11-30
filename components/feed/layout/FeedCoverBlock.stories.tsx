import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { fn } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyEvent, storyHostMember, storyPhotos } from '@/.storybook/fixtures';
import { STORY_THEME, storyGraduates, storyInvitationMedia } from '@/.storybook/invitation';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';

const event = storyEvent();
const withPhoto = storyEvent({ coverMedia: storyPhotos[0] });

const meta = {
    title: 'Feed/Layout/FeedCoverBlock',
    component: FeedCoverBlock,
    args: { event, isHost: true, wishlist: false },
    parameters: { layout: 'fullscreen', app: { event, member: storyHostMember } },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/*', () => new HttpResponse(null, { status: 404 })));
    },
    decorators: [
        withAppContext,
        (Story) => (
            <div className="mx-auto max-w-2xl pb-3">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof FeedCoverBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

// No cover photo: Add cover photo in the corner.
export const NoCoverHost: Story = {};

export const NoCoverHostNarrow: Story = {
    tags: ['visual-mobile-only'],
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
};

export const NoCoverNoSessions: Story = { args: { event: storyEvent({ sessions: [] }) } };

export const WithCover: Story = { args: { event: withPhoto } };

// A theme's top illustration in the invitation, on an event without a cover photo: at its size, wider than the page
// and while editing.
const topArt = { src: '/images/post-flowers.png', scale: 1, animation: 'none' as const };
export const TopArt: Story = { args: { topArt, clearPill: true } };
export const TopArtWide: Story = { args: { topArt: { ...topArt, scale: 2.5 }, clearPill: true } };
export const TopArtEditing: Story = { args: { topArt, clearPill: true, editing: true } };

// Edit mode: no Add cover photo, and nothing under the settings button.
export const Editing: Story = { args: { editing: true } };
export const EditingWithCover: Story = { args: { event: withPhoto, editing: true } };

// The invitation shows its own Places: the cover leaves out its place buttons (KAN-293).
export const WithoutPlaces: Story = { tags: ['visual-desktop-only'], args: { places: false } };
export const WithoutPlacesNarrow: Story = {
    tags: ['visual-mobile-only'],
    args: { places: false },
    decorators: NoCoverHostNarrow.decorators,
};

// A Graduation event (KAN-306): the graduates take the banner's place, with the title and the buttons.
const graduation = storyEvent({ eventType: 'GRADUATION' });
const graduatesCtx = buildRenderContext(defaultFeedLayout(), STORY_THEME, storyInvitationMedia);
export const Graduates: Story = { args: { event: graduation, graduates: storyGraduates(3), graduatesCtx, clearPill: true } };

// No graduates yet: the host adds the first one; a guest sees the banner.
export const GraduatesHostEmpty: Story = { args: { event: graduation, graduates: [], graduatesCtx, onAddGraduate: fn(), clearPill: true } };
export const GraduatesGuestEmpty: Story = { args: { event: graduation, isHost: false, graduates: [], graduatesCtx, clearPill: true } };
