import '@/components/event/feedBackdrop.css';

import { useQueryClient } from '@tanstack/react-query';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { fn } from 'storybook/test';

import { FeedBackdropLayer } from '@/components/event/FeedBackdropLayer';
import { FeedEditPencil } from '@/components/feed/edit/FeedEditPencil';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedDesignTop } from '@/components/feed/layout/FeedDesignTop';
import { FeedInvitationTopRow } from '@/components/feed/layout/FeedInvitationTopRow';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedTopFrame, type FeedTopProps, PLAIN_PARTS } from '@/components/feed/layout/FeedTopFrame';
import { InvitationRsvpPicture } from '@/components/feed/rsvp/InvitationRsvpPicture';
import { MemberInvitationRsvp } from '@/components/feed/rsvp/MemberInvitationRsvp';
import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import { useFeedTop } from '@/hooks/useFeedTop';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import type { EventDetailResponseDto, EventGiftAccountResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultLookWash } from '@/lib/defaultLook';
import { eventThemeStyle } from '@/lib/eventTheme';
import { feedColumnClass } from '@/lib/feedColumn';
import { defaultFeedLayout, drawsLook, feedLayoutKeys } from '@/lib/feedLayout';
import type { FeedPageMode } from '@/lib/feedMode';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { feedBackdropClassName, feedBackdropStyle } from '@/lib/feedPageBackdrop';
import { feedPageTheme } from '@/lib/feedPageTheme';
import { EVERY_SECTION_SINCE, everySection, isReadyInvitation } from '@/lib/feedStarterSections';
import { type FeedThemeSwitchTarget, planFeedThemeSwitch } from '@/lib/feedThemes';
import type { FeedTopArt } from '@/lib/feedTopArt';
import { giftAccountKeys } from '@/lib/giftAccount';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { requestPhotoTone } from '@/lib/invitation/photoToneStore';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { FeedModuleKey, InvitationSection, SectionType } from '@/lib/invitation/sections';
import { themeDesignSchema } from '@/lib/invitation/theme';
import { pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';
import { useIsHost } from '@/providers/EventProvider';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import { STORY_GUEST_MEMBER_ID, storyEvent, storyModules, storyPhotos, storySession } from './fixtures';
import baptismSwan from './readyThemes/baptism-swan.json';
import wedding001 from './readyThemes/wedding-001.json';
import wedding005 from './readyThemes/wedding-005.json';

// A new event's invitation (the finished look), on a theme right after the host picked it: the page as the feed draws it.

export type ReadyTheme = Omit<FeedThemeSwitchTarget, 'imageIds'> & {
    imageUrls: Record<string, string>;
    pageTone?: FeedLayoutDto['pageTone'];
    slotTones?: FeedLayoutDto['slotTones'];
};

// A real theme from staging (copied 2026-12-23), without its example names and texts: its colours, fonts, backgrounds,
// frames and drawings, and how its sections use them. Its pictures are in assets/themes, named after the theme. The
// browser can't measure them here, as it can't on the site: only the server's tones keep the text readable.
function readyTheme(data: { document: unknown; theme: unknown; pageTone: unknown; slotTones: unknown }): ReadyTheme {
    const ids = [...JSON.stringify(data.theme).matchAll(/"mediaId":"([^"]+)"/g)].map(([, id]) => id);
    const imageUrls = Object.fromEntries(ids.map((id) => [id, `/storybook-assets/themes/${id}.webp`]));
    Object.values(imageUrls).forEach((url) => requestPhotoTone(url, async () => undefined));
    return {
        document: invitationDocumentSchema.parse(data.document),
        theme: themeDesignSchema.parse(data.theme),
        imageUrls,
        pageTone: data.pageTone as ReadyTheme['pageTone'],
        slotTones: data.slotTones as ReadyTheme['slotTones'],
    };
}

// Γάμος 001: cream florals and a dark brown band.
export const LIGHT_THEME = readyTheme(wedding001);
// Γάμος 005: dark olive leaves, with a cream band.
export const DARK_THEME = readyTheme(wedding005);
// Κύκνος: a baptism's pink swan on white.
export const BAPTISM_THEME = readyTheme(baptismSwan);

// The themes' title fonts, which the app gets from the backend.
export const THEME_FONTS = [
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
const HOST_PHOTOS = {
    'm-a': '/images/couple-hero.png',
    'm-b': '/images/couple-hero.png',
    'm-1': '/images/venue.png',
    'm-2': '/images/post-cake.png',
    'm-photo': '/images/venue.png',
};

// What the host has written: the samples' texts and photos, on the sections the event started with.
const WRITTEN: readonly SectionType[] = [
    'invitation',
    'coupleProfiles',
    'parentsPhoto',
    'baby',
    'godparents',
    'contact',
    'weddingSponsors',
    'ourStoryProposal',
    'accommodation',
    'faq',
    'gift',
    'coupleContact',
    'dressCode',
    'gallery',
];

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

function withSponsors(section: InvitationSection, names: readonly string[]): InvitationSection {
    if (section.type !== 'weddingSponsors') return section;
    return { ...section, data: { ...section.data, sponsors: names.map((name, index) => ({ id: `sponsor-${index}`, name })) } };
}

export type ReadyPageProps = {
    // Null: the host has picked none, so a new event has its default look (KAN-346).
    theme: ReadyTheme | null;
    event: EventDetailResponseDto;
    // The host has written their texts and added their photos.
    written?: boolean;
    // An event from before the finished look, with every section in its own order: its theme saved back then, or picked since.
    older?: 'saved' | 'picked';
    mode?: FeedPageMode;
    // Draws only this section, on the background it has on the whole page.
    only?: SectionType;
    // Draws only this tool's block.
    onlyTool?: FeedModuleKey;
    // The event's gift account.
    gift?: EventGiftAccountResponseDto;
    // "Made with StoryWall" in the last section, as the page has it.
    closingLine?: boolean;
    // The wedding sponsors' names, without photos.
    sponsors?: readonly string[];
    // The host is editing it.
    editing?: boolean;
    // What the RSVP section holds, in place of what the viewer gets before replying.
    rsvp?: ReactNode;
    // The Edit pencil and the Invitation | Social Feed switch over the cover, as on an event with both.
    coverRow?: boolean;
};

// The theme as a switch from before the finished look left it: the title's style was not stored yet.
function savedBefore(document: InvitationDocument): InvitationDocument {
    const sections = document.sections.map((section) =>
        section.type === 'feedCover' ? { ...section, data: { ...section.data, titleStyle: undefined, joinerStyle: undefined } } : section,
    );
    return { ...document, sections };
}

function switched(start: InvitationDocument, { document, theme }: ReadyTheme): InvitationDocument {
    return planFeedThemeSwitch(start, { document, theme, imageIds: new Set() }, new Set());
}

export function ReadyPage({
    theme,
    event,
    written = false,
    older,
    mode = 'invitation',
    only,
    onlyTool,
    gift,
    closingLine = false,
    sponsors,
    editing = false,
    rsvp,
    coverRow = false,
}: ReadyPageProps) {
    const queryClient = useQueryClient();
    useState(() => gift && queryClient.setQueryData(giftAccountKeys.event(event.id), gift));
    const text = useSectionCopy();
    const shown = older ? { ...event, createdAt: OLDER } : event;
    const start = defaultFeedLayout({ sections: everySection(shown, text) });
    const picked = theme ? switched(start, theme) : start;
    const design = older === 'saved' ? savedBefore(picked) : picked;
    const own = written ? { ...design, sections: design.sections.map(filledIn) } : design;
    const filled = sponsors ? { ...own, sections: own.sections.map((section) => withSponsors(section, sponsors)) } : own;
    // A photo isn't among the sections an event starts with.
    const extra = only === 'photo' ? [SAMPLE_SECTIONS.photo as InvitationSection] : [];
    const isOnly = (section: InvitationSection) => (onlyTool ? moduleOfBlock(section) === onlyTool : section.type === only);
    const document =
        only || onlyTool
            ? { ...filled, sections: filled.sections.filter((section) => section.type === 'feedCover' || isOnly(section)).concat(extra) }
            : filled;
    const layout: FeedLayoutDto = {
        themeSlug: theme ? 'story' : null,
        revision: 1,
        document,
        design: theme?.theme ?? null,
        imageUrls: { ...theme?.imageUrls, ...HOST_PHOTOS },
        pageTone: theme?.pageTone,
        slotTones: theme?.slotTones,
        updatedAt: '2026-12-22T10:00:00Z',
    };
    return (
        <FeedEditorFlagProvider enabled>
            {/* The theme's fonts */}
            <style>{THEME_FONTS}</style>
            {/* Page */}
            <ReadyFeed
                event={shown}
                layout={layout}
                mode={mode}
                bare={Boolean(only ?? onlyTool)}
                editing={editing}
                rsvp={rsvp}
                coverRow={coverRow}
                closingLine={closingLine}
            />
        </FeedEditorFlagProvider>
    );
}

const coverOf = (event: EventDetailResponseDto, isHost: boolean) =>
    function Cover(topArt: FeedTopArt | null) {
        return <FeedCoverBlock event={event} isHost={isHost} wishlist={false} topArt={topArt} buttons={false} />;
    };

// The RSVP section on Save my date (hooks/useFeedRsvpPart), without its lazy loading.
function ReadyRsvp({ event, isHost }: { event: EventDetailResponseDto; isHost: boolean }) {
    if (isHost) return <InvitationRsvpPicture event={event} note />;
    return <MemberInvitationRsvp event={event} memberId={STORY_GUEST_MEMBER_ID} rsvpId={null} closed={false} />;
}

// FeedTop without its lazy loading: a story's page is drawn before its play function starts, so no wait has to cover
// loading it.
function ReadyTop(props: FeedTopProps & { mode: FeedPageMode }) {
    if (props.view.design && props.mode === 'invitation') return <FeedDesignTop {...props} />;
    return drawsLook(props.view, props.mode) ? <FeedLookTop {...props} /> : <FeedTopFrame {...props} parts={PLAIN_PARTS} />;
}

// The host's edit mode on the same page, its saved layout already in the cache.
function ReadyEditTop({ event, layout, endLine }: { event: EventDetailResponseDto; layout: FeedLayoutDto; endLine: ReactNode }) {
    const queryClient = useQueryClient();
    useState(() => queryClient.setQueryData(feedLayoutKeys.detail(event.id), layout));
    return (
        <FeedEditTop
            event={event}
            scope="all"
            guest={{ cover: coverOf(event, false), rsvp: <ReadyRsvp event={event} isHost /> }}
            onDone={fn()}
            cover={coverOf(event, true)}
            rsvp={<ReadyRsvp event={event} isHost />}
            endLine={endLine}
        />
    );
}

type ReadyFeedProps = {
    event: EventDetailResponseDto;
    layout: FeedLayoutDto;
    mode: FeedPageMode;
    // Without the cover.
    bare: boolean;
    editing: boolean;
    rsvp?: ReactNode;
    coverRow: boolean;
    closingLine: boolean;
};

// The page around an invitation, with a layout as the server sends it.
export function ReadyFeed({ event, layout, mode, bare, editing, rsvp, coverRow, closingLine }: ReadyFeedProps) {
    const endLine = closingLine ? <InvitationFooter /> : null;
    const isHost = useIsHost();
    const view = useFeedTop(event, undefined, layout, false);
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
            <div
                className={cn(
                    'feed-backdrop-content',
                    closingLine ? 'max-md:pb-(--tab-bar-h)' : 'pb-24 md:pb-10',
                    feedColumnClass(mode === 'invitation' && isReadyInvitation(event)),
                )}
            >
                {editing ? (
                    <ReadyEditTop event={event} layout={layout} endLine={endLine} />
                ) : (
                    <ReadyTop
                        view={view}
                        mode={mode}
                        cover={bare ? null : coverOf(event, isHost)}
                        coverRow={
                            coverRow && (
                                <FeedInvitationTopRow
                                    pencil={isHost && <FeedEditPencil onClick={fn()} />}
                                    modeSwitch={<FeedModeSwitch mode="invitation" onSelect={fn()} />}
                                />
                            )
                        }
                        stories={null}
                        rsvp={rsvp ?? <ReadyRsvp event={event} isHost={isHost} />}
                        moduleBlock={moduleBlock}
                        endLine={endLine}
                    />
                )}
            </div>
        </div>
    );
}
