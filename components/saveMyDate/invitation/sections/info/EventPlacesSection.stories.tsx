import '@/components/saveMyDate/invitation/invitation.css';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { storyEvent, storyModules, storySession } from '@/.storybook/fixtures';
import { LINK_EDIT_TOOLS, STORY_THEME, storyInvitationMedia, storySection } from '@/.storybook/invitation';
import { stagingThemeMedia, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedEventData, feedEventDetails, withEventDates, withEventDetails } from '@/lib/feedEventDetails';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationDocument } from '@/lib/invitation/document';
import { buildRenderContext, type MediaResolver, themeCssVars } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';

// The feed's Date, Countdown and Places, drawn from the event as useFeedTop draws them (KAN-293).
type Args = { event: EventDetailResponseDto; canvasTools?: CanvasTools; theme?: ThemeDesign };

const withSchedule = (sessions: EventDetailResponseDto['sessions']) =>
    storyEvent({ sessions, modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule']) });

const threePlaces = withSchedule([
    storySession({ locationAddress: 'Oia, Santorini' }),
    storySession({ id: 'ses-photos', title: 'Photos', startAt: '2026-07-04T16:30:00Z', isMain: false, locationName: 'Oia castle', displayOrder: 1 }),
    storySession({ id: 'ses-party', title: 'Reception', startAt: '2026-07-04T18:00:00Z', isMain: false, locationName: 'Villa Rosa', displayOrder: 2 }),
    storySession({ id: 'ses-dance', title: 'Party', startAt: '2026-07-04T22:00:00Z', isMain: false, locationName: 'Villa Rosa', displayOrder: 3 }),
]);
const onePlace = withSchedule([storySession({ locationAddress: 'Oia, Santorini' })]);
// A wedding's ceremony (the main session) and reception (the secondary one), at two places.
const ceremonyAndReception = withSchedule([
    storySession({ locationAddress: 'Oia, Santorini' }),
    storySession({ id: 'ses-party', title: 'Reception', startAt: '2026-07-04T18:00:00Z', isMain: false, isSecondary: true, locationName: 'Villa Rosa', locationAddress: 'Imerovigli, Santorini', displayOrder: 1 }),
]);
const birthday = storyEvent({ ...ceremonyAndReception, eventType: 'BIRTHDAY' });
// Γάμος 001's pictures, then the stories' own media.
const weddingMedia: MediaResolver = (mediaId) => stagingThemeMedia(mediaId) ?? storyInvitationMedia(mediaId);
// The stories' theme with Γάμος 001's place pictures: the sample theme's own is a photo, which no theme has there.
const PLACES_THEME: ThemeDesign = {
    ...STORY_THEME,
    art: { ...STORY_THEME.art, ceremonyIcon: WEDDING_001_THEME.art.ceremonyIcon, receptionIcon: WEDDING_001_THEME.art.receptionIcon },
};
// Without the Schedule module the backend sends no sessions: the event's own place shows.
const noSessions = storyEvent({ location: { name: 'Santorini town hall', address: 'Fira, Santorini', mapsUrl: null } });

function Page({ event, canvasTools, theme = PLACES_THEME }: Args) {
    const data = feedEventData(event);
    const document: InvitationDocument = withEventDates(
        { ...SAMPLE_DOCUMENT, sections: [storySection('date'), storySection('countdown'), storySection('locations')] },
        data,
    );
    const ctx = withEventDetails({ ...buildRenderContext(document, theme, weddingMedia), canvasTools }, feedEventDetails(data));
    return (
        <div className={`smd-invitation ${INVITATION_FONT_CLASSES}`} style={themeCssVars(ctx)}>
            {/* Sections */}
            {document.sections.map((section, index) => (
                <InvitationSection key={section.id} section={section} index={index} ctx={ctx} />
            ))}
        </div>
    );
}

const meta = {
    title: 'SaveMyDate/Info/EventPlacesSection',
    component: Page,
    parameters: { layout: 'fullscreen' },
    args: { event: threePlaces },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

// Each place once, in the schedule's order, with the sessions held there.
export const ThreePlaces: Story = { tags: ['visual-desktop-only'] };
export const ThreePlacesMobile: Story = { tags: ['visual-mobile-only'] };

// One place takes the whole width.
export const OnePlace: Story = { tags: ['visual-desktop-only'], args: { event: onePlace } };
export const OnePlaceMobile: Story = { tags: ['visual-mobile-only'], args: { event: onePlace } };

export const EventPlaceOnly: Story = { tags: ['visual-desktop-only'], args: { event: noSessions } };

// A wedding in Γάμος 001: the church picture over the ceremony's place, the glasses over the reception's.
export const WeddingPictures: Story = { tags: ['visual-desktop-only'], args: { event: ceremonyAndReception, theme: WEDDING_001_THEME } };
export const WeddingPicturesMobile: Story = { tags: ['visual-mobile-only'], args: { event: ceremonyAndReception, theme: WEDDING_001_THEME } };

// Other event types show no pictures, whatever the theme has.
export const BirthdayNoPictures: Story = { tags: ['visual-mobile-only'], args: { event: birthday, theme: WEDDING_001_THEME } };

// What the host sees in the editor: each place's map button, opening a note that the event owns it.
export const HostEditing: Story = { args: { event: onePlace, canvasTools: LINK_EDIT_TOOLS } };
