import '@/components/event/feedBackdrop.css';

import type { CSSProperties } from 'react';

import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { eventThemeStyle } from '@/lib/eventTheme';
import { feedColumnClass } from '@/lib/feedColumn';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import { feedBackdropClassName, feedBackdropStyle } from '@/lib/feedPageBackdrop';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { EVERY_SECTION_SINCE, everySection, isReadyInvitation } from '@/lib/feedStarterSections';
import { type FeedThemeSwitchTarget, planFeedThemeSwitch } from '@/lib/feedThemes';
import type { FeedTopArt } from '@/lib/feedTopArt';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import { themeDesignSchema } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';
import { useIsHost } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import { storyEvent, storyModules, storyPhotos, storySession } from './fixtures';
import baptismSwan from './readyThemes/baptism-swan.json';
import wedding001 from './readyThemes/wedding-001.json';
import wedding005 from './readyThemes/wedding-005.json';

// A new event's invitation (the finished look), on a theme right after the host picked it: the page as the feed draws it.

export type ReadyTheme = Omit<FeedThemeSwitchTarget, 'imageIds'> & { imageUrls: Record<string, string>; pageTone?: FeedLayoutDto['pageTone'] };

// A real theme from staging (copied 2026-12-23), without its example names and texts: its colours, fonts, backgrounds,
// frames and drawings, and how its sections use them. Its pictures are in assets/themes, named after the theme.
function readyTheme(data: { document: unknown; theme: unknown; pageTone: unknown }): ReadyTheme {
    const ids = JSON.stringify(data.theme).matchAll(/"mediaId":"([^"]+)"/g);
    return {
        document: invitationDocumentSchema.parse(data.document),
        theme: themeDesignSchema.parse(data.theme),
        imageUrls: Object.fromEntries([...ids].map(([, id]) => [id, `/storybook-assets/themes/${id}.webp`])),
        pageTone: data.pageTone as ReadyTheme['pageTone'],
    };
}

// Γάμος 001: cream florals and a dark brown band.
export const LIGHT_THEME = readyTheme(wedding001);
// Γάμος 005: dark olive leaves, with a cream band.
export const DARK_THEME = readyTheme(wedding005);
// Κύκνος: a baptism's pink swan on white.
export const BAPTISM_THEME = readyTheme(baptismSwan);

// The themes' title fonts, which the app gets from the backend.
const THEME_FONTS = [
    ['GFSTheokritos', 'gfs-theokritos'],
    ['Mynerve', 'mynerve'],
]
    .map(([family, file]) => `@font-face{font-family:"${family}";src:url("/storybook-assets/fonts/${file}.woff2") format("woff2");}`)
    .join('');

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

const CHURCH = { locationName: 'Ιερός Ναός Αγίου Νικολάου', locationAddress: 'Καλλιθέα' };
const HALL = { locationName: 'Κτήμα Αύρα', locationAddress: 'Παλλήνη' };
const CEREMONY = storySession({ title: 'Τελετή', ...CHURCH });
const RECEPTION = { id: 'ses-party', title: 'Δεξίωση', startAt: '2026-07-04T17:00:00Z', isMain: false, isSecondary: true, displayOrder: 1 };

// The ceremony and the reception at two places, or at one.
export const TWO_VENUES = [CEREMONY, storySession({ ...RECEPTION, ...HALL })];
export const ONE_VENUE = [CEREMONY, storySession({ ...RECEPTION, ...CHURCH })];

const OLDER = '2026-12-01T10:00:00Z';

// The host's own photos in the samples.
const HOST_PHOTOS = { 'm-a': '/images/couple-hero.png', 'm-b': '/images/couple-hero.png', 'm-1': '/images/venue.png', 'm-2': '/images/post-cake.png' };

// What the host has written: the samples' texts and photos, on the sections the event started with.
const WRITTEN: readonly SectionType[] = ['invitation', 'coupleProfiles', 'parentsPhoto', 'baby', 'godparents', 'contact', 'weddingSponsors', 'ourStoryProposal', 'accommodation', 'faq', 'gift', 'coupleContact', 'dressCode', 'gallery'];

function filledIn(section: InvitationSection): InvitationSection {
    if (!WRITTEN.includes(section.type)) return section;
    const sample = SAMPLE_SECTIONS[section.type as keyof typeof SAMPLE_SECTIONS] as InvitationSection;
    const own = section.data as Record<string, unknown>;
    const data = { ...own, ...(sample.data as Record<string, unknown>) };
    for (const key of ['partnerA', 'partnerB', 'parentA', 'parentB'] as const) {
        const partner = own[key] as { frame?: unknown } | undefined;
        if (partner?.frame) data[key] = { ...(data[key] as object), frame: partner.frame };
    }
    if (section.type === 'coupleProfiles') data.partnerB = { ...(data.partnerB as object), photo: { source: 'media', mediaId: 'm-b' } };
    if (section.type === 'parentsPhoto') {
        data.parentA = { ...(data.parentA as object), photo: { source: 'media', mediaId: 'm-a' } };
        data.parentB = { ...(data.parentB as object), photo: { source: 'media', mediaId: 'm-b' } };
    }
    // The theme's colours, not the sample's.
    for (const key of Object.keys(data).filter((name) => /Style$|Color$/.test(name))) data[key] = own[key];
    return { ...section, data } as InvitationSection;
}

export type ReadyPageProps = {
    theme: ReadyTheme;
    event: EventDetailResponseDto;
    // The host has written their texts and added their photos.
    written?: boolean;
    // An event from before the finished look, with every section in its own order: its theme saved back then, or picked since.
    older?: 'saved' | 'picked';
    mode?: FeedPageMode;
};

// The theme as a switch from before the finished look left it: the title's style was not stored yet.
function savedBefore(document: InvitationDocument): InvitationDocument {
    const sections = document.sections.map((section) =>
        section.type === 'feedCover' ? { ...section, data: { ...section.data, titleStyle: undefined, joinerStyle: undefined } } : section,
    );
    return { ...document, sections };
}

export function ReadyPage({ theme, event, written = false, older, mode = 'invitation' }: ReadyPageProps) {
    const text = useSectionCopy();
    const shown = older ? { ...event, createdAt: OLDER } : event;
    const start = defaultFeedLayout({ sections: everySection(shown, text) });
    const { imageUrls, pageTone, ...target } = theme;
    const picked = planFeedThemeSwitch(start, { ...target, imageIds: new Set() }, new Set());
    const design = older === 'saved' ? savedBefore(picked) : picked;
    const document = written ? { ...design, sections: design.sections.map(filledIn) } : design;
    const layout: FeedLayoutDto = { themeSlug: 'story', revision: 1, document, design: theme.theme, imageUrls: { ...imageUrls, ...HOST_PHOTOS }, pageTone, updatedAt: '2026-12-22T10:00:00Z' };
    return (
        <FeedEditorFlagProvider enabled>
            {/* The theme's fonts */}
            <style>{THEME_FONTS}</style>
            {/* Page */}
            <ReadyFeed event={shown} layout={layout} mode={mode} />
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
    const { theme, backdrop = null, cardColor, tone } = feedPageTheme(null, view.pageBackground, view.backdrop);
    const style = {
        ...eventThemeStyle(theme?.backgroundColor, { cardColor, toned: Boolean(tone) }),
        ...feedBackdropStyle(backdrop),
        ...pageToneStyle(tone),
    } as CSSProperties;
    return (
        <div data-event-scope="" {...pageToneProps(tone)} className={cn('min-h-screen bg-event', feedBackdropClassName(backdrop))} style={style}>
            {/* Fixed picture */}
            {backdrop?.fixed && <FeedBackdropLayer />}
            {/* Invitation */}
            <div className={cn('feed-backdrop-content pb-24 md:pb-10', feedColumnClass(mode === 'invitation' && isReadyInvitation(event)))}>
                <FeedLookTop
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
