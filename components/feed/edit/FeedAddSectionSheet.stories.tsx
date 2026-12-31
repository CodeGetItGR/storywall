import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { FeedAddSectionSheet } from '@/components/feed/edit/FeedAddSectionSheet';
import { FeedPremiumTiles } from '@/components/feed/edit/FeedPremiumTiles';
import { useFeedInvitationAddItems } from '@/hooks/useFeedInvitationAddItems';
import { type PricedExtrasSource, usePricedExtras } from '@/hooks/usePricedExtras';
import { COMBINATION_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { EventTypeConvention } from '@/lib/api/types';
import { feedAddList } from '@/lib/feedAddList';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import type { PremiumTile } from '@/lib/feedModuleTiles';
import { buildFeedSectionPreviews } from '@/lib/feedSectionPreview';
import type { AddedElementKind } from '@/lib/invitation/addedElements';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import type { EventPlace } from '@/lib/invitation/eventPlaces';
import type { NewSectionType } from '@/lib/invitation/newSection';
import type { RenderContext } from '@/lib/invitation/render';

// The wall theme: no Save my date samples, so every row previews a new section.
const previews = (types: NewSectionType[], eventType: string, eventDetails?: RenderContext['eventDetails'], eventData?: InvitationEventData) =>
    buildFeedSectionPreviews({
        types,
        document: defaultFeedLayout(),
        theme: wallThemeDesign(null),
        media: () => undefined,
        eventType,
        samples: null,
        fonts: [],
        locale: 'en',
        eventDetails,
        eventData,
    });
const listFor = (eventType: string) => feedAddList(defaultFeedLayout(), eventType, []);

type InvitationArgs = {
    eventType: EventTypeConvention;
    types: NewSectionType[];
    onAdd: () => void;
    onClose: () => void;
    // The spacer and link button, when the "+" has a block above it (KAN-336, KAN-337).
    elementKinds?: AddedElementKind[];
    eventDetails?: RenderContext['eventDetails'];
    eventData?: InvitationEventData;
    // The Premium tiles, and where the extras with a price come from.
    tiles?: PremiumTile[];
    priced?: PricedExtrasSource;
};

const PAGE = defaultFeedLayout();

// Invitation mode's list, as edit mode hands it to the sheet.
function InvitationSheet({ eventType, types, onAdd, onClose, elementKinds, eventDetails, eventData, tiles, priced }: InvitationArgs) {
    const extras = usePricedExtras(priced ?? null, PAGE, fn());
    const items = useFeedInvitationAddItems(previews(types, eventType, eventDetails, eventData), eventType);
    return (
        <FeedAddSectionSheet
            kind="invitation"
            open
            items={items}
            tiles={tiles && <FeedPremiumTiles tiles={tiles} eventId="e1" eventType={eventType} onAdd={fn()} />}
            extras={extras}
            elementKinds={elementKinds}
            onAdd={onAdd}
            onClose={onClose}
        />
    );
}

const meta = {
    title: 'Feed/Edit/FeedAddSectionSheet',
    component: InvitationSheet,
    args: { eventType: 'WEDDING', types: listFor('WEDDING'), onAdd: fn(), onClose: fn() },
    decorators: [withAppContext],
} satisfies Meta<typeof InvitationSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

// The eye opens the section's preview in a small window.
const openPreview = async (name: string, copy: ReturnType<typeof copyFor>['InvitationEditor']) => {
    const page = within(document.body);
    await userEvent.click(await page.findByRole('button', { name: `${copy.preview}: ${name}` }));
    const dialog = await page.findByRole('dialog', { name }, { timeout: 10_000 });
    // The popup fades and scales in.
    await waitFor(() => expect(dialog).toBeVisible(), { timeout: 10_000 });
};

export const Wedding: Story = {};
export const Baptism: Story = { args: { eventType: 'BAPTISM', types: listFor('BAPTISM') } };
// A shower has the gift; a birthday, and the types that share its list, don't (KAN-293).
export const BabyShower: Story = { tags: ['visual-desktop-only'], args: { eventType: 'BABY_SHOWER', types: listFor('BABY_SHOWER') } };
export const Birthday: Story = { tags: ['visual-desktop-only'], args: { eventType: 'BIRTHDAY', types: listFor('BIRTHDAY') } };
export const NothingLeft: Story = { args: { types: [] } };
// A "+" under a block: the spacer and link button come first (KAN-336, KAN-337).
export const UnderABlock: Story = { args: { elementKinds: ['spacer', 'link'] } };

// The extras that cost more, after the tiles the event has.
const trial = (extras: ('qr' | 'socialFeed')[]): PricedExtrasSource => ({ kind: 'trial', plans: COMBINATION_PLANS, extras, setExtras: fn() });
const PREMIUM = { types: ['faq'] as NewSectionType[], tiles: [{ module: 'he_or_she', action: 'add' }] as PremiumTile[] };
export const PricedExtras: Story = { args: { ...PREMIUM, priced: trial(['qr']) } };
// Social Feed brings the other two.
export const PricedExtrasIncluded: Story = { args: { ...PREMIUM, priced: trial(['socialFeed']) } };

export const PreviewOpen: Story = {
    args: { types: ['faq', 'dressCode'] },
    play: async ({ globals }) => {
        const copy = copyFor(globals).InvitationEditor;
        await openPreview(copy.sectionNames.faq, copy);
    },
};

// The event's places, as the feed's Places draws them.
const place = (key: string, name: string, address: string, sessions: string[]): EventPlace => ({
    key,
    sessions,
    name,
    address,
    mapUrl: `https://maps.google.com/?q=${encodeURIComponent(name)}`,
    source: 'schedule',
});
const eventPlaces = [
    place('church', 'Agios Nikolaos church', 'Kifisias 12, Athens', ['Ceremony']),
    place('venue', 'Ktima Lazaridi', 'Drama 661 00', ['Reception']),
];

// Places' preview: the feed's Places, with the event's places and their map buttons (KAN-330).
export const PreviewPlaces: Story = {
    args: { types: ['locations', 'faq'], eventDetails: { iso: '2027-07-12T18:30', places: eventPlaces } },
    play: async ({ globals, canvasElement }) => {
        const copy = copyFor(globals).InvitationEditor;
        await openPreview(copy.sectionNames.locations, copy);
        const body = within(canvasElement.ownerDocument.body);
        await expect(await body.findAllByText('Ktima Lazaridi')).not.toHaveLength(0);
    },
};

// Date's preview: the event's own date, as the feed draws it (KAN-330).
export const PreviewDate: Story = {
    args: {
        types: ['date', 'faq'],
        eventDetails: { iso: '2027-09-18T18:00', places: [] },
        eventData: {
            eventType: 'WEDDING',
            title: 'Eleni & Nikos',
            timezone: 'Europe/Athens',
            startAt: '2027-09-18T15:00:00Z',
            rsvp: null,
            cover: null,
            location: { name: null, address: null, mapsUrl: null },
            sessions: null,
            joinUrl: null,
        },
    },
    play: async ({ globals, canvasElement }) => {
        const copy = copyFor(globals).InvitationEditor;
        await openPreview(copy.sectionNames.date, copy);
        await expect(await within(canvasElement.ownerDocument.body).findAllByText('18')).not.toHaveLength(0);
    },
};
