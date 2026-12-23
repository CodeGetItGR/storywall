import '@/components/event/feedBackdrop.css';

import type { CSSProperties } from 'react';

import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultLookWash } from '@/lib/defaultLook';
import { eventThemeStyle } from '@/lib/eventTheme';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import { feedBackdropClassName, feedBackdropStyle } from '@/lib/feedPageBackdrop';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { EVERY_SECTION_SINCE, everySection } from '@/lib/feedStarterSections';
import { type FeedThemeSwitchTarget, planFeedThemeSwitch } from '@/lib/feedThemes';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';
import { useIsHost } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import { storyEvent, storyModules, storyPhotos } from './fixtures';
import { storyInvitationMedia } from './invitation';
import { type StagingBackground, stagingSlot, stagingThemeMedia, WEDDING_001_THEME } from './stagingThemes';

// A new event's invitation (the finished look), on a theme right after the host picked it: the page as the feed draws it.

export type ReadyTheme = Omit<FeedThemeSwitchTarget, 'imageIds'> & { imageUrls: Record<string, string>; pageTone?: FeedLayoutDto['pageTone'] };

type ThemeSlots = Record<'top' | 'content' | 'extra', StagingBackground>;
type ThemeColors = { slots: ThemeSlots; text: Record<keyof ThemeSlots, string>; colors: ThemeDesign['colors'] };

const FRAME = { frameId: 'fr-oval', boxScale: 1, animation: 'none' } as const;

// A theme built as the originals are: its cover's title style, a frame for each photo, and sections on its three
// backgrounds, each with the colour it writes in there.
function readyTheme({ slots, text, colors }: ThemeColors): ReadyTheme {
    const styled = (type: 'invitation' | 'date' | 'countdown', slot: keyof ThemeSlots) => {
        const sample = SAMPLE_SECTIONS[type] as InvitationSection;
        const title = { id: `${type}-title`, kind: 'text', role: 'title', text: 'Τίτλος', style: { size: 32, color: text[slot] } };
        // The theme's numbers in the colour of their band, not in the sample's.
        const data = type === 'countdown' ? { ...sample.data, numberStyle: { size: 44 } } : sample.data;
        return { ...sample, data, elements: [title], style: { ...sample.style, background: { kind: 'theme', slot } } } as InvitationSection;
    };
    const frame = (id: string) => ({ ...FRAME, id, kind: 'photoFrame', imageX: 50, imageY: 50, zoom: 1, imageWidth: 0, imageHeight: 0 });
    const top = {
        ...SAMPLE_SECTIONS.top,
        elements: [frame('top-frame'), { id: 'top-title', kind: 'text', role: 'title', text: 'Τίτλος', style: { size: 54, color: text.top } }],
        style: { ...SAMPLE_SECTIONS.top.style, background: { kind: 'theme', slot: 'top' } },
    } as InvitationSection;
    const couple = {
        ...SAMPLE_SECTIONS.blank,
        elements: [frame('groom'), frame('bride')],
        style: { ...SAMPLE_SECTIONS.blank.style, background: { kind: 'theme', slot: 'content' } },
    } as InvitationSection;
    const names = Object.values(slots).flatMap((name) => [`${name}-mobile`, `${name}-desktop`]);
    return {
        document: {
            ...defaultFeedLayout(),
            themeId: 'story-theme',
            sections: [top, styled('invitation', 'content'), styled('date', 'extra'), styled('countdown', 'top'), couple],
        },
        theme: {
            ...WEDDING_001_THEME,
            colors,
            backgrounds: { top: stagingSlot(slots.top), content: stagingSlot(slots.content), extra: stagingSlot(slots.extra) },
        },
        imageUrls: Object.fromEntries([
            ...names.map((name) => [name, stagingThemeMedia(name) ?? '']),
            ...['m-frame-art', 'm-frame-mask', 'wedding-001-ceremony-icon'].map((name) => [name, stagingThemeMedia(name) ?? storyInvitationMedia(name) ?? '']),
        ]),
    };
}

export const LIGHT_THEME = readyTheme({
    slots: { top: 'wedding-001-top', content: 'wedding-002-content', extra: 'wedding-001-content' },
    text: { top: '#6f5626', content: '#5d4a72', extra: '#6f5626' },
    colors: { ...WEDDING_001_THEME.colors, text: '#6f5626' },
});

// Dark leaves, with light bands between them.
export const DARK_THEME = readyTheme({
    slots: { top: 'wedding-005-content', content: 'wedding-005-top', extra: 'wedding-001-content' },
    text: { top: '#f8f1e2', content: '#4b4a26', extra: '#4b4a26' },
    colors: { text: '#4b4a26', primary: '#ab8f69', buttonBg: '#ab8f69', secondary: '#efe7ec', buttonText: '#ffffff' },
});

// A wedding made since the finished look, with every tool the invitation draws.
export function readyWedding(overrides: Partial<EventDetailResponseDto> = {}): EventDetailResponseDto {
    return storyEvent({
        id: 'evt-ready',
        title: 'Μαρία & Γιώργος',
        createdAt: EVERY_SECTION_SINCE,
        coverMedia: storyPhotos[0],
        modules: storyModules(['posts', 'stories', 'save_my_date', 'rsvp', 'schedule', 'wishbook', 'playlist']),
        ...overrides,
    });
}

const OLDER = '2026-12-01T10:00:00Z';

// The host's own photos in the samples.
const HOST_PHOTOS = { 'm-a': '/images/couple-hero.png', 'm-b': '/images/couple-hero.png', 'm-1': '/images/venue.png', 'm-2': '/images/post-cake.png' };

// What the host has written: the samples' texts and photos, on the sections the event started with.
const WRITTEN: readonly SectionType[] = ['invitation', 'coupleProfiles', 'parentsPhoto', 'weddingSponsors', 'ourStoryProposal', 'accommodation', 'faq', 'gift', 'coupleContact', 'dressCode', 'gallery'];

function filledIn(section: InvitationSection): InvitationSection {
    if (!WRITTEN.includes(section.type)) return section;
    const sample = SAMPLE_SECTIONS[section.type as keyof typeof SAMPLE_SECTIONS] as InvitationSection;
    const own = section.data as Record<string, unknown>;
    const data = { ...own, ...(sample.data as Record<string, unknown>) };
    for (const key of ['partnerA', 'partnerB'] as const) {
        const partner = own[key] as { frame?: unknown } | undefined;
        if (section.type === 'coupleProfiles' && partner?.frame) data[key] = { ...(data[key] as object), frame: partner.frame };
    }
    if (section.type === 'coupleProfiles') data.partnerB = { ...(data.partnerB as object), photo: { source: 'media', mediaId: 'm-b' } };
    // The theme's colours, not the sample's.
    for (const key of Object.keys(data).filter((name) => /Style$|Color$/.test(name))) data[key] = own[key];
    return { ...section, data } as InvitationSection;
}

export type ReadyPageProps = {
    // Null: the host has picked none, so a new event has its default look (KAN-346).
    theme: ReadyTheme | null;
    event: EventDetailResponseDto;
    // The host has written their texts and added their photos.
    written?: boolean;
    // The same page on an event from before the finished look.
    older?: boolean;
    mode?: FeedPageMode;
};

function switched(start: InvitationDocument, { document, theme }: ReadyTheme): InvitationDocument {
    return planFeedThemeSwitch(start, { document, theme, imageIds: new Set() }, new Set());
}

export function ReadyPage({ theme, event, written = false, older = false, mode = 'invitation' }: ReadyPageProps) {
    const text = useSectionCopy();
    const start = defaultFeedLayout({ sections: everySection({ ...event, createdAt: EVERY_SECTION_SINCE }, text) });
    const picked = theme ? switched(start, theme) : start;
    const document = written ? { ...picked, sections: picked.sections.map(filledIn) } : picked;
    const layout: FeedLayoutDto = {
        themeSlug: theme ? 'story' : null,
        revision: 1,
        document,
        design: theme?.theme ?? null,
        imageUrls: { ...theme?.imageUrls, ...HOST_PHOTOS },
        pageTone: theme?.pageTone,
        updatedAt: '2026-12-22T10:00:00Z',
    };
    return (
        <FeedEditorFlagProvider enabled>
            <ReadyFeed event={older ? { ...event, createdAt: OLDER } : event} layout={layout} mode={mode} />
        </FeedEditorFlagProvider>
    );
}

const coverOf = (event: EventDetailResponseDto, isHost: boolean) =>
    function Cover(topArt: FeedTopArt | null) {
        return <FeedCoverBlock event={event} isHost={isHost} wishlist={false} topArt={topArt} places={false} />;
    };

function ReadyFeed({ event, layout, mode }: { event: EventDetailResponseDto; layout: FeedLayoutDto; mode: FeedPageMode }) {
    const isHost = useIsHost();
    const view = useFeedTop(event, undefined, layout);
    const moduleBlock = useFeedModuleBlockPart(event);
    const look = mode === 'invitation' ? view.defaultLook : null;
    const { theme, backdrop = null, cardColor, tone, wash } = feedPageTheme(null, view.pageBackground, view.backdrop, look && defaultLookWash(look));
    const style = {
        ...eventThemeStyle(theme?.backgroundColor, { cardColor, toned: Boolean(tone) }),
        ...(wash && { backgroundImage: wash }),
        ...feedBackdropStyle(backdrop),
        ...pageToneStyle(tone),
    } as CSSProperties;
    return (
        <div data-event-scope="" {...pageToneProps(tone)} className={cn('min-h-screen bg-event', feedBackdropClassName(backdrop))} style={style}>
            {/* Fixed picture */}
            {backdrop?.fixed && <FeedBackdropLayer />}
            {/* Invitation */}
            <div className="feed-backdrop-content mx-auto w-full lg:max-w-2xl">
                <FeedTop
                    view={view}
                    mode={mode}
                    cover={coverOf(event, isHost)}
                    stories={null}
                    rsvp={isHost ? null : <FeedRsvpBlock eventId={event.id} deadline={null} />}
                    moduleBlock={moduleBlock}
                />
            </div>
        </div>
    );
}
