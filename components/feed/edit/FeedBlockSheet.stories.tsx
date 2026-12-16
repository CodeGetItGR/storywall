import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { type ComponentProps, useCallback, useEffect, useState } from 'react';
import { fn } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { useStoryPanel } from '@/.storybook/sectionSettings';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { FeedBlockSheet } from '@/components/feed/edit/FeedBlockSheet';
import type { FeedSectionBackground } from '@/components/feed/edit/FeedSectionBackgroundFields';
import type { FeedSectionContent } from '@/hooks/useFeedSectionContent';
import type { PhotoIssue } from '@/hooks/usePhotoSlotUploads';
import type { PhotoUploadSlots } from '@/hooks/usePhotoUploads';
import { PhotoUploadsContext } from '@/hooks/usePhotoUploadsContext';
import { feedSettingsGroups } from '@/lib/feedEditing';
import type { PinnedPhoto } from '@/lib/feedPinned';
import type { PhotoProblem } from '@/lib/invitation/photoUpload';
import { createPhotoUploadStore } from '@/lib/invitation/photoUploadStore';

const PHOTOS = ['/images/post-florals.png', '/images/post-cake.png', '/images/post-flowers.png'];

// The picture's own path is its id here.
const media = (id: string) => id.split('#')[0];

const photosOf = (count: number): PinnedPhoto[] =>
    Array.from({ length: count }, (_, i) => ({ id: `p${i}`, image: { source: 'media', mediaId: `${PHOTOS[i % PHOTOS.length]}#${i}` } }));

type SheetProps = { title: string; isDesktop: boolean } & Partial<ComponentProps<typeof FeedBlockSheet>>;

function Sheet(props: SheetProps) {
    return (
        <FeedBlockSheet
            open
            scope={null}
            groups={[]}
            parts={[]}
            partLabels={{ cover: '', title: '', date: '', location: '', description: '' }}
            membersOnly={null}
            onMembersOnly={fn()}
            promptText={null}
            onPromptText={fn()}
            pinned={null}
            pinnedUploading={false}
            media={media}
            onAddPinned={fn()}
            onRemovePinned={fn()}
            onMovePinned={fn()}
            onOpenPart={fn()}
            onClose={fn()}
            {...props}
        />
    );
}

// A sample section's whole sheet: its inputs, Add photo, Members only, then its styling.
function SectionSheet({ sectionId, ...args }: SheetArgs & { sectionId: string }) {
    const { scope, groups } = useStoryPanel(sectionId, false);
    const [content] = useState(() => contentWith());
    return <Sheet {...args} scope={scope} groups={feedSettingsGroups(groups)} content={content} membersOnly={false} />;
}

type SheetArgs = { title: string; isDesktop: boolean };

// The photo prompt's sheet, typing into it. Also shows FeedPromptField.
function PromptSheet(args: SheetArgs) {
    const [value, setValue] = useState('');
    return <Sheet {...args} promptText={value} onPromptText={setValue} />;
}

// Pinned photos' sheet, taking photos out of it. Also shows FeedPinnedField and FeedPinnedTile.
type PinnedOptions = { uploading?: boolean; problem?: PhotoProblem };

function PinnedSheet({ count, uploading = false, problem, ...args }: SheetArgs & PinnedOptions & { count: number }) {
    const [photos, setPhotos] = useState(() => photosOf(count));
    const remove = useCallback((id: string) => setPhotos((list) => list.filter((photo) => photo.id !== id)), []);
    return <Sheet {...args} pinned={photos} pinnedUploading={uploading} pinnedProblem={problem} onRemovePinned={remove} />;
}

const meta = {
    title: 'Feed/Edit/FeedBlockSheet',
    component: PromptSheet,
    args: { title: '', isDesktop: true },
    parameters: { layout: 'fullscreen' },
    // The app's own name for the section, in the language the story is shown in.
    render: (args, { globals }) => <PromptSheet {...args} title={copyFor(globals).InvitationEditor.sectionNames.feedPrompt} />,
    decorators: [
        (Story) => (
            <div className="min-h-120">
                <Story />
            </div>
        ),
    ],
    play: async () => {
        await waitForOpen('dialog');
    },
} satisfies Meta<typeof PromptSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const pinnedStory = (count: number, options: PinnedOptions = {}): Story => ({
    render: (args, { globals }) => (
        <PinnedSheet {...args} {...options} count={count} title={copyFor(globals).InvitationEditor.sectionNames.feedPinned} />
    ),
});
const onPhone: Story = { args: { isDesktop: false }, globals: { viewport: { value: 'mobile' } } };

// A Save my date section: a photo in it, its text's colour, and its own background colour. Also shows FeedSectionPhotoField,
// FeedSectionTextColorField and FeedSectionBackgroundFields.
const noBackground: FeedSectionBackground = { color: undefined, onColor: fn() };
const contentWith = (background: Partial<FeedSectionBackground> = {}, problem: PhotoProblem | null = null): FeedSectionContent => ({
    textColor: '#4A3B32',
    themeColors: ['#7A3B2E', '#F5E6D3'],
    uploading: false,
    problem,
    onPhoto: fn(),
    onTextColor: fn(),
    background: { ...noBackground, ...background },
});
const sectionWith = (background: Partial<FeedSectionBackground> = {}, problem: PhotoProblem | null = null): Story => {
    const content = contentWith(background, problem);
    return {
        render: (args, { globals }) => (
            <Sheet {...args} title={copyFor(globals).InvitationEditor.sectionNames.dressCode} content={content} membersOnly={false} />
        ),
    };
};

const sampleSection = (type: 'contact' | 'faq' | 'date'): Story => ({
    render: (args, { globals }) => <SectionSheet {...args} sectionId={`s-${type}`} title={copyFor(globals).InvitationEditor.sectionNames[type]} />,
});

// The gallery's sheet, adding nothing for real. A full gallery has all 10 photos.
function GallerySheet({ count, issue, ...args }: SheetArgs & { count: number; issue?: PhotoIssue }) {
    const { scope, groups } = useStoryPanel('s-gallery', false);
    const [content] = useState(() => contentWith());
    const [slots] = useState<PhotoUploadSlots>(() => ({
        uploads: createPhotoUploadStore(),
        upload: async () => {},
        canPick: () => true,
        report: fn(),
        issue,
    }));
    // The photos are put in once, as the sheet opens.
    const { edit, addUploaded } = scope;
    useEffect(() => {
        const photos = photosOf(count).map((photo) => photo.image);
        for (const photo of photos) if (photo.source === 'media') addUploaded(photo.mediaId, media(photo.mediaId));
        edit((draft) => {
            const section = draft.sections.find((item) => item.id === 's-gallery');
            if (section?.type === 'gallery') section.data.images = photos;
        });
    }, [addUploaded, count, edit]);
    return (
        <PhotoUploadsContext.Provider value={slots}>
            <Sheet {...args} scope={scope} groups={feedSettingsGroups(groups)} content={content} membersOnly={false} />
        </PhotoUploadsContext.Provider>
    );
}

const galleryStory = (count: number, issue?: PhotoIssue): Story => ({
    render: (args, { globals }) => (
        <GallerySheet {...args} count={count} issue={issue} title={copyFor(globals).InvitationEditor.sectionNames.gallery} />
    ),
});
const galleryFailed: PhotoIssue = { problem: 'failed', sectionId: 's-gallery', key: null };
const galleryFull: PhotoIssue = { problem: 'galleryFull', sectionId: 's-gallery', key: null };

// A block with nothing of its own to edit, shown to members only.
const membersOnlyStory: Story = {
    render: (args, { globals }) => <Sheet {...args} title={copyFor(globals).InvitationEditor.sectionNames.dressCode} membersOnly />,
};

export const PhotoPrompt: Story = {};
export const PhotoPromptMobile: Story = onPhone;

export const InvitationSection: Story = sectionWith();
export const InvitationSectionMobile: Story = { ...sectionWith(), ...onPhone };
// The photo picked for the section didn't upload.
export const InvitationSectionPhotoFailed: Story = sectionWith({}, 'failed');
// The photo picked for the section was a GIF.
export const InvitationSectionPhotoWrongType: Story = sectionWith({}, 'type');
// The photo picked for the section was over 10 MB.
export const InvitationSectionPhotoTooBig: Story = sectionWith({}, 'size');
export const InvitationSectionPhotoTooBigMobile: Story = { ...sectionWith({}, 'size'), ...onPhone };
// A colour the text can't be read on.
export const InvitationSectionBackgroundColor: Story = sectionWith({ color: '#7A3B2E' });

export const Contact: Story = sampleSection('contact');
export const ContactMobile: Story = { ...sampleSection('contact'), ...onPhone };
export const Faq: Story = sampleSection('faq');
// The gallery's photos, over the layout that was there before.
export const Gallery: Story = galleryStory(3);
export const GalleryMobile: Story = { ...galleryStory(3), ...onPhone };
export const GalleryEmpty: Story = galleryStory(0);
export const GalleryFull: Story = galleryStory(10, galleryFull);
export const GalleryFailed: Story = galleryStory(1, galleryFailed);
export const GalleryFailedMobile: Story = { ...galleryStory(1, galleryFailed), ...onPhone };
export const DateSection: Story = sampleSection('date');

export const MembersOnly: Story = membersOnlyStory;
export const MembersOnlyMobile: Story = { ...membersOnlyStory, ...onPhone };

export const PinnedPhotos: Story = pinnedStory(3);
export const PinnedPhotosMobile: Story = { ...pinnedStory(3), ...onPhone };
export const PinnedPhotosEmpty: Story = pinnedStory(0);
// Six is the most: no Add photo tile.
export const PinnedPhotosFull: Story = pinnedStory(6);
export const PinnedPhotosUploading: Story = pinnedStory(1, { uploading: true });
// The photo picked didn't upload.
export const PinnedPhotosFailed: Story = pinnedStory(2, { problem: 'failed' });
export const PinnedPhotosFailedMobile: Story = { ...pinnedStory(2, { problem: 'failed' }), ...onPhone };
// The photo picked was over 10 MB.
export const PinnedPhotosTooBig: Story = pinnedStory(2, { problem: 'size' });
// The feed has no room for more photos.
export const PinnedPhotosNoRoom: Story = pinnedStory(2, { problem: 'full' });

// KAN-341: the invitation text section's ready-made texts. The sample wording is in the story's language, as the editor reads
// it in the app's.
const READY_TEXTS = {
    el: [
        { id: 't1', body: 'Με μεγάλη χαρά\nσας προσκαλούμε στον γάμο μας' },
        { id: 't2', body: 'Μαζί με τις οικογένειές μας\nσας περιμένουμε να μοιραστούμε\nτην πιο όμορφη μέρα της ζωής μας' },
        { id: 't3', body: 'Ήρθε η ώρα να πούμε το «ναι»\nκαι θέλουμε να είστε εκεί' },
    ],
    en: [
        { id: 't1', body: 'With great joy\nwe invite you to our wedding' },
        { id: 't2', body: 'Together with our families\nwe hope you will join us\non the happiest day of our lives' },
        { id: 't3', body: "It's time to say yes\nand we want you there" },
    ],
};
type ReadyTextsState = 'row' | 'list' | 'loading' | 'failed';

// The sheet with its ready-made texts: picking one marks it, as the section above takes it.
function ReadyTextsSheet({ state, language, ...args }: SheetArgs & { state: ReadyTextsState; language: 'el' | 'en' }) {
    const texts = READY_TEXTS[language];
    const [listOpen, setListOpen] = useState(state !== 'row');
    const [currentText, setCurrentText] = useState(texts[1].body);
    const [content] = useState(() => contentWith());
    const openList = useCallback(() => setListOpen(true), []);
    const closeList = useCallback(() => setListOpen(false), []);
    const pick = useCallback((text: { body: string }) => setCurrentText(text.body), []);
    const empty = state === 'loading' || state === 'failed';
    return (
        <Sheet
            {...args}
            content={content}
            membersOnly={false}
            readyTexts={{
                listOpen,
                texts: empty ? [] : texts,
                loading: state === 'loading',
                failed: empty,
                currentText,
                font: 'Georgia, serif',
                openList,
                closeList,
                retry: fn(),
                pick,
            }}
        />
    );
}

const readyTextsStory = (state: ReadyTextsState): Story => ({
    render: (args, { globals }) => (
        <ReadyTextsSheet
            {...args}
            state={state}
            language={globals.locale === 'el' ? 'el' : 'en'}
            title={copyFor(globals).InvitationEditor.sectionNames.invitation}
        />
    ),
});

// The row at the top of the sheet.
export const ReadyTextsRow: Story = { ...readyTextsStory('row'), tags: ['visual-desktop-only'] };
export const ReadyTextsRowMobile: Story = { ...readyTextsStory('row'), ...onPhone, tags: ['visual-mobile-only'] };
// The list, the text in the section now marked.
export const ReadyTextsList: Story = { ...readyTextsStory('list'), tags: ['visual-desktop-only'] };
export const ReadyTextsListMobile: Story = { ...readyTextsStory('list'), ...onPhone, tags: ['visual-mobile-only'] };
// Reading the list again after it failed.
export const ReadyTextsLoading: Story = { ...readyTextsStory('loading'), tags: ['visual-desktop-only'] };
// The list didn't load.
export const ReadyTextsFailed: Story = { ...readyTextsStory('failed'), tags: ['visual-desktop-only'] };
export const ReadyTextsFailedMobile: Story = { ...readyTextsStory('failed'), ...onPhone, tags: ['visual-mobile-only'] };
