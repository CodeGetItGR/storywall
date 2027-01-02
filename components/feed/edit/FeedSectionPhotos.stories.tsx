import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import { useMemo, useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { useStore } from 'zustand';

import { copyFor } from '@/.storybook/copy';
import {
    LONG_NAME,
    LONG_UNIVERSITY,
    onDark,
    STORY_THEME,
    storyGraduates,
    storyInvitationMedia,
    storyPeople,
    storySection,
    withStoryFacts,
} from '@/.storybook/invitation';
import { feedCanvasTools } from '@/components/feed/edit/feedCanvasTools';
import { FeedEditBlock } from '@/components/feed/edit/FeedEditBlock';
import { FeedEditInvitationSection } from '@/components/feed/edit/FeedEditInvitationSection';
import { FeedLook } from '@/components/feed/layout/FeedLook';
import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import type { PhotoIssue } from '@/hooks/usePhotoSlotUploads';
import type { PhotoUploadSlots } from '@/hooks/usePhotoUploads';
import { PhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import { feedBlockControls } from '@/lib/feedEditing';
import { withGraduates } from '@/lib/feedGraduates';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { FEED_BLOCK_FALLBACK_STYLE } from '@/lib/feedThemeStyles';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { eventFieldLinks } from '@/lib/invitation/eventData';
import { createSection } from '@/lib/invitation/newSection';
import { type PhotoFieldSlot, photoFrameSlot, photoSlotKey, removeFieldPhoto } from '@/lib/invitation/photoSlots';
import { createPhotoUploadStore } from '@/lib/invitation/photoUploadStore';
import { buildRenderContext, onPageBackdrop } from '@/lib/invitation/render';
import type { GraduatesStyle, InvitationSection as Section } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';

const noop = () => {};
// A theme whose page colour is dark.
const DARK: ThemeDesign = { ...STORY_THEME, colors: { ...STORY_THEME.colors, secondary: '#2F2B2D' } };
const onPage = <T extends Section>(section: T): T => ({ ...section, style: { ...section.style, background: { kind: 'theme', slot: 'auto' } } });
const ACTIONS = { onSelect: noop, onToggleVisible: noop, onDelete: noop };

type PhotosStoryProps = {
    section: Section;
    theme?: ThemeDesign;
    // As guests see it, without the tools.
    guest?: boolean;
    // A photo on its way, by its key.
    uploading?: string;
    issue?: PhotoIssue;
    darkPage?: boolean;
    // A Graduation event's cover, in the layout's own cover's place: its graduates are the Graduates cards'.
    cover?: Section;
};

// One of the feed's photo sections in edit mode, with its photo tools working but for the upload itself.
function PhotosStory({ section, theme = STORY_THEME, guest = false, uploading, issue, darkPage = false, cover }: PhotosStoryProps) {
    const locale = useLocale();
    const [store] = useState(() => {
        const base = defaultFeedLayout();
        const sections = cover ? base.sections.map((item) => (item.type === 'feedCover' ? cover : item)) : base.sections;
        return createInvitationEditorStore({ ...base, themeId: 'story', sections: [...sections, section] });
    });
    const document = useStore(store, (state) => state.document);
    const [slots] = useState<PhotoUploadSlots>(() => {
        const uploads = createPhotoUploadStore();
        if (uploading) uploads.getState().set(uploading, { percent: 45 });
        return { uploads, upload: async () => {}, canPick: () => false, report: noop, issue };
    });
    const backdrop = useMemo(() => (darkPage ? feedPageBackdrop(document, DARK) : null), [darkPage, document]);
    const { tone } = feedPageTheme(null, undefined, backdrop);
    const ctx = useMemo(() => {
        const plain = withGraduates(
            buildRenderContext(document, theme, storyInvitationMedia),
            document.sections.find((item) => item.type === 'feedCover'),
        );
        const built = backdrop ? onPageBackdrop(plain, backdrop.color) : plain;
        if (guest) return built;
        const onRemovePhoto = (slot: PhotoFieldSlot) => store.getState().edit(removeFieldPhoto(slot.sectionId, slot.path));
        return {
            ...built,
            canvasTools: feedCanvasTools({ edit: store.getState().edit, onRemoveElement: noop, onRemovePhoto, fieldLinks: eventFieldLinks('e1') }),
        };
    }, [backdrop, document, guest, store, theme]);
    const index = document.sections.findIndex((item) => item.id === section.id);
    const current = document.sections[index];

    return (
        <PhotoUploadsContext.Provider value={slots}>
            <div {...pageToneProps(tone)} style={pageToneStyle(tone)} className={darkPage ? 'bg-[#2f2b2d]' : undefined}>
                <FeedLook ctx={ctx} lang={locale} fontFaces="">
                    {guest ? (
                        <InvitationSection section={current} index={index} ctx={ctx} />
                    ) : (
                        <FeedEditBlock
                            section={current}
                            name={current.name}
                            controls={feedBlockControls(document.sections, current, { rsvpMoves: true })}
                            selected
                            actions={ACTIONS}
                        >
                            <FeedEditInvitationSection section={current} index={index} ctx={ctx} />
                        </FeedEditBlock>
                    )}
                </FeedLook>
            </div>
        </PhotoUploadsContext.Provider>
    );
}

const couple = storySection('coupleProfiles');
const { partnerA, partnerB } = couple.data;
const withPhoto = { source: 'media' as const, mediaId: 'm-g1' };
const bothPhotos = storySection('coupleProfiles', { partnerA: { ...partnerA, photo: withPhoto }, partnerB: { ...partnerB, photo: withPhoto } });
const noPhotos = storySection('coupleProfiles', { partnerA: { ...partnerA, photo: undefined }, partnerB: { ...partnerB, photo: undefined } });
const shaped = (photoShape: ThemeDesign['photoShape']): ThemeDesign => ({ ...STORY_THEME, photoShape });

// The photos hosts put in the feed's Save my date sections: the people's, and a gallery's first ones. Also shows
// FeedPersonPhotoTools, FeedPhotoSlotProgress and FeedPhotoIssue.
const meta = {
    title: 'Feed/Edit/FeedSectionPhotos',
    component: PhotosStory,
    args: { section: bothPhotos },
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-2xl bg-white pb-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof PhotosStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Couple: Story = {};
export const CoupleEmpty: Story = { args: { section: noPhotos } };
export const CoupleOnDark: Story = { args: { section: onDark(bothPhotos) } };
export const CoupleEmptyOnDark: Story = { args: { section: onDark(noPhotos) } };
export const CoupleAsGuest: Story = { args: { guest: true } };
// Guests never see an empty place.
export const CoupleEmptyAsGuest: Story = {
    args: { section: noPhotos, guest: true },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.family-photo')).toBeNull();
    },
};
// The theme's framed photo: empty, with its photo, on a dark page, a photo on its way and one too large.
const framedPhoto = (mediaId: string | undefined) => {
    const photo = mediaId ? ({ source: 'media', mediaId } as const) : undefined;
    const section = createSection('photoFrame', 'WEDDING', () => 'framed');
    return onPage({
        ...section,
        style: FEED_BLOCK_FALLBACK_STYLE,
        elements: section.elements.map((element) => ({ ...element, frameId: 'fr-oval', photo })),
    } as Section);
};
const PLAIN: ThemeDesign = {
    ...STORY_THEME,
    backgrounds: {
        top: { mode: 'cover', stableRepeat: false },
        content: { mode: 'cover', stableRepeat: false },
        extra: { mode: 'cover', stableRepeat: false },
    },
};
const frameKey = photoSlotKey(photoFrameSlot('framed'));
export const FrameEmpty: Story = { args: { section: framedPhoto(undefined), theme: PLAIN } };
export const FrameEmptyOnDarkPage: Story = { args: { section: framedPhoto(undefined), theme: PLAIN, darkPage: true } };
export const FrameFilled: Story = { args: { section: framedPhoto('m-framed'), theme: PLAIN } };
export const FrameFilledOnDarkPage: Story = { args: { section: framedPhoto('m-framed'), theme: PLAIN, darkPage: true } };
export const FrameUploading: Story = { args: { section: framedPhoto('m-framed'), theme: PLAIN, uploading: frameKey } };
export const FrameTooLarge: Story = {
    args: { section: framedPhoto(undefined), theme: PLAIN, issue: { problem: 'size', sectionId: null, key: frameKey } },
};
export const FrameAsGuest: Story = { args: { section: framedPhoto('m-framed'), theme: PLAIN, guest: true } };

export const CoupleLongNames: Story = {
    args: {
        section: storySection('coupleProfiles', {
            partnerA: { ...partnerA, name: LONG_NAME, photo: withPhoto },
            partnerB: { ...partnerB, name: 'Κωνσταντίνος', photo: withPhoto },
        }),
    },
};

// The theme's photo shape, and the tools outside it.
export const ShapeCircle: Story = { args: { theme: shaped('circle') } };
export const ShapeDiamond: Story = { args: { theme: shaped('diamond') } };
export const ShapeDiamondEmpty: Story = { args: { theme: shaped('diamond'), section: noPhotos } };

// Photos the host has moved and zoomed: in the theme's shape, in the wide band, and as guests see them.
const moved = { imageX: 20, imageY: 80, zoom: 1.8, imageWidth: 0, imageHeight: 0 };
const movedCouple = storySection('coupleProfiles', {
    partnerA: { ...partnerA, photo: withPhoto, photoPlace: moved },
    partnerB: { ...partnerB, photo: withPhoto },
});
export const CoupleMoved: Story = { args: { section: movedCouple, theme: shaped('circle') } };
export const CoupleMovedAsGuest: Story = { args: { section: movedCouple, theme: shaped('circle'), guest: true } };
export const PhotoBand: Story = { args: { section: storySection('photo', { photo: withPhoto }) } };
export const PhotoBandMovedAsGuest: Story = { args: { section: storySection('photo', { photo: withPhoto, photoPlace: moved }), guest: true } };

export const Baby: Story = { args: { section: storySection('baby', { babyPhoto: withPhoto }) } };
export const BabyEmpty: Story = { args: { section: storySection('baby', { babyPhoto: undefined }) } };
export const Parents: Story = { args: { section: storySection('parentsPhoto') } };
export const Godparents: Story = { args: { section: storySection('godparents', { godparents: storyPeople(3) }) } };
export const SponsorsOne: Story = { args: { section: storySection('weddingSponsors', { sponsors: storyPeople(1) }) } };
export const SponsorsAsGuest: Story = { args: { section: storySection('weddingSponsors', { sponsors: storyPeople(2) }), guest: true } };

// One on its way, over the photo it replaces; and one that didn't upload.
export const Uploading: Story = { args: { uploading: `field:${couple.id}:partnerA.photo` } };
const failed: PhotoIssue = { problem: 'failed', sectionId: couple.id, key: `field:${couple.id}:partnerB.photo` };
export const Failed: Story = { args: { issue: failed } };
export const FailedOnDark: Story = { args: { section: onDark(noPhotos), issue: failed } };

// Delete leaves the empty place.
export const Deleted: Story = {
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).InvitationEditor.photos;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getAllByRole('button', { name: copy.gallery.delete })[0]);
        await expect(canvas.getByRole('button', { name: copy.upload })).toBeVisible();
    },
};

const emptyGallery = storySection('gallery', { images: [] });
export const GalleryEmpty: Story = { args: { section: emptyGallery } };
export const GalleryEmptyOnDark: Story = { args: { section: onDark(emptyGallery) } };
export const GalleryFailed: Story = { args: { section: emptyGallery, issue: { problem: 'type', sectionId: emptyGallery.id, key: null } } };
export const GalleryEmptyAsGuest: Story = {
    tags: ['visual-skip'],
    args: { section: emptyGallery, guest: true },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('section')).toBeNull();
    },
};

// On a theme's dark page, the section having no background of its own.
export const DarkPage: Story = { args: { section: onPage(bothPhotos), darkPage: true } };
export const DarkPageEmpty: Story = { args: { section: onPage(noPhotos), darkPage: true } };

// Graduates in the feed: a card per graduate of the cover's, swiping sideways, read-only in edit mode too. Two of them
// list fun facts.
const graduatesBlock = (style: GraduatesStyle) => storySection('graduates', { style });
const cover = (graduates: ReturnType<typeof storyGraduates>) => storySection('feedCover', { graduates });
export const GraduatesPlain: Story = { args: { section: graduatesBlock('plain'), cover: cover(withStoryFacts(storyGraduates(2))) } };
export const GraduatesCap: Story = { args: { section: graduatesBlock('cap'), cover: cover(storyGraduates(2)) } };
export const GraduatesCapEmpty: Story = { args: { section: graduatesBlock('cap'), cover: cover(storyGraduates(2, false)) } };
export const GraduatesStickers: Story = { args: { section: graduatesBlock('stickers'), cover: cover(storyGraduates(3)) } };
export const GraduatesPolaroids: Story = { args: { section: graduatesBlock('polaroids'), cover: cover(storyGraduates(2)) } };
export const GraduatesCover: Story = { args: { section: graduatesBlock('cover'), cover: cover(withStoryFacts(storyGraduates(2))) } };
export const GraduatesCoverLongTexts: Story = {
    args: {
        section: graduatesBlock('cover'),
        cover: cover(
            storyGraduates(1).map((graduate) => ({
                ...graduate,
                name: LONG_NAME,
                university: LONG_UNIVERSITY,
                facts: ['Έχει διαβάσει όλο τον Αστικό Κώδικα δύο φορές, και τις δύο μέσα σε ένα καλοκαίρι', 'Θέλει να γίνει δικαστής'],
            })),
        ),
    },
};
export const GraduatesCoverAsGuest: Story = { args: { section: graduatesBlock('cover'), cover: cover(storyGraduates(2)), guest: true } };
