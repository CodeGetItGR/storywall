import type { Locale } from '@/i18n/config';
import type { AuthorDto, EventDetailResponseDto, MediaResponseDto, RsvpReportDto, RsvpResponseDto, VendorRowDto } from '@/lib/api/types';

import type { StoryAppContext } from '../appContext';
import {
    STORY_EVENT_ID,
    STORY_HOST_MEMBER_ID,
    storyAppConfig,
    storyAuthor,
    storyComment,
    storyEvent,
    storyMedia,
    storyMember,
    storyModules,
    storyPost,
    storyReactionTypes,
    storySession,
    storyStory,
    storyUser,
} from '../fixtures';
import { SAMPLE_TEXT } from './sampleText';

// The wedding on every app screen of the landing pages, in one language. Dates count from the story clock
// (2026-06-15 12:00 UTC).

const NOW = Date.parse('2026-06-15T12:00:00Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000 - 60_000).toISOString();

export const photoUrl = (name: string) => `/storybook-assets/site-screens/${name}.webp`;
export const photo = (name: string, width: number, height: number) => storyMedia(name, { mediaUrl: photoUrl(name), width, height });

const MODULES = storyModules(['posts', 'rsvp', 'playlist', 'stories', 'gallery', 'wishbook', 'schedule', 'vendors']);

export function sampleWedding(locale: Locale, overrides: Partial<EventDetailResponseDto> = {}): EventDetailResponseDto {
    const text = SAMPLE_TEXT[locale];
    return storyEvent({
        title: text.couple,
        schedule: {
            ...storyEvent().schedule,
            startAt: '2027-08-07T16:00:00Z',
            endAt: '2027-08-08T02:00:00Z',
            coverageEndsAt: '2028-06-15T12:00:00Z',
            rsvpDeadline: '2027-07-15T20:59:00Z',
        },
        location: { name: text.place, address: null, mapsUrl: null },
        coverMedia: photo('cover', 616, 336),
        sessions: [
            storySession({ title: text.ceremony, startAt: '2027-08-07T16:00:00Z', locationName: text.church }),
            storySession({
                id: 'ses-party',
                title: text.reception,
                isMain: false,
                isSecondary: true,
                displayOrder: 1,
                startAt: '2027-08-07T18:00:00Z',
                locationName: text.estate,
            }),
        ],
        modules: MODULES,
        uploadToken: 'up-story',
        ...overrides,
    });
}

const reactionTypes = [
    { ...storyReactionTypes[0], id: 'rt-FIRE', code: 'FIRE', emoji: '🔥' },
    { ...storyReactionTypes[1], id: 'rt-ADORE', code: 'ADORE', emoji: '😍' },
    { ...storyReactionTypes[2], id: 'rt-LOVE', code: 'LOVE', emoji: '❤️' },
];

const appConfig = { ...storyAppConfig, reactionTypesByEventType: { WEDDING: reactionTypes } } as typeof storyAppConfig;

// A guest looking at the wedding.
export function asGuest(locale: Locale): StoryAppContext {
    const displayName = SAMPLE_TEXT[locale].people.me;
    const [firstName, lastName] = displayName.split(' ');
    return {
        appConfig,
        event: sampleWedding(locale),
        user: { ...storyUser, firstName, lastName, profilePictureUrl: photoUrl('me') },
        member: storyMember({ displayName, avatarUrl: photoUrl('me') }),
    };
}

// The bride looking at her own wedding.
export function asHost(locale: Locale): StoryAppContext {
    const displayName = SAMPLE_TEXT[locale].people.bride;
    const [firstName, lastName] = displayName.split(' ');
    return {
        appConfig,
        event: sampleWedding(locale),
        user: { ...storyUser, firstName, lastName, profilePictureUrl: photoUrl('nefeli') },
        member: storyMember({ id: STORY_HOST_MEMBER_ID, role: 'HOST', displayName, avatarUrl: photoUrl('nefeli') }),
    };
}

const guest = (memberId: string, displayName: string, avatar: string, customRole: string | null = null) =>
    storyAuthor({ memberId, displayName, role: 'ATTENDEE', avatarUrl: photoUrl(avatar), customRole });

const media = {
    dance: photo('dance', 672, 466),
    church: photo('church', 680, 508),
    blackAndWhite: photo('bw', 680, 509),
    airport: [photo('air1', 337, 336), photo('air2', 337, 336)],
    party: [photo('party2', 490, 490), photo('party1', 512, 512)],
};

type SamplePost = Parameters<typeof storyPost>[0] & { said?: [AuthorDto, string][]; days: number };

function post(id: string, author: AuthorDto, { said = [], days, ...overrides }: SamplePost) {
    const createdAt = overrides.createdAt ?? daysAgo(days);
    return storyPost({
        id,
        author,
        authorMemberId: author.memberId,
        createdAt,
        commentCount: said.length,
        recentComments: said.map(([by, content], index) =>
            storyComment(`${id}-${index}`, { author: by, authorMemberId: by.memberId, content, createdAt }),
        ),
        ...overrides,
    });
}

export function sampleFeed(locale: Locale) {
    const { people, roles, posts: text } = SAMPLE_TEXT[locale];
    const relative = guest('m-mar', people.relative, 'maria', roles.family);
    const maidOfHonor = guest('m-dan', people.maidOfHonor, 'danai', roles.maidOfHonor);
    const bride = guest('m-nef', people.bride, 'nefeli', roles.bride);
    const groom = guest('m-ore', people.groom, 'orestis');
    const ioanna = guest('m-ioa', people.ioanna, 'ioanna');
    const airport = {
        content: text.airport,
        media: media.airport,
        reactionCount: 2,
        reactionCounts: { LOVE: 1, ADORE: 1 },
        said: [
            [groom, text.airportComments[0]],
            [ioanna, text.airportComments[1]],
        ] as [AuthorDto, string][],
    };
    return {
        stories: [guest('m-and', people.andreas, 'andreas'), guest('m-nef', people.nefeli, 'nefeli'), relative].map((author, index) =>
            storyStory(`s${index}`, author),
        ),
        dance: post('p-dance', relative, {
            days: 46,
            content: '',
            media: [media.dance],
            reactionCount: 3,
            reactionCounts: { FIRE: 2, ADORE: 1 },
            said: [
                [guest('m-kat', people.katerina, 'katerina'), text.danceComments[0]],
                [guest('m-dim', people.dimitris, 'dimitris'), text.danceComments[1]],
            ],
            commentCount: 3,
        }),
        party: post('p-party', relative, { days: 46, content: text.party, media: media.party }),
        church: post('p-church', maidOfHonor, { days: 51, content: text.church, media: [media.church] }),
        justNow: post('p-new', bride, { ...airport, days: 0, createdAt: new Date(NOW - 5_000).toISOString() }),
        home: [
            post('h1', relative, {
                days: 37,
                content: text.blackAndWhite,
                media: [media.blackAndWhite],
                reactionCount: 3,
                reactionCounts: { LOVE: 2, FIRE: 1 },
                said: [
                    [bride, text.blackAndWhiteComments[0]],
                    [groom, text.blackAndWhiteComments[1]],
                ],
            }),
            post('h2', maidOfHonor, {
                days: 37,
                content: text.church,
                media: [media.church],
                reactionCount: 3,
                reactionCounts: { ADORE: 2, FIRE: 1 },
                said: [
                    [groom, text.churchComments[0]],
                    [ioanna, text.churchComments[1]],
                ],
            }),
            post('h3', bride, { ...airport, days: 37 }),
            post('h4', bride, { days: 37, type: 'TEXT', media: [], content: text.text }),
        ],
    };
}

export const sampleVendors = [
    { id: 'v1', memberId: 'mem-v1', vendorType: 'PHOTOGRAPHER', businessName: 'Studio Light', link: null, hiddenByHost: false, optedOut: false },
] as unknown as VendorRowDto[];

// The host's album, newest first; two of its files are videos.
export const sampleAlbum: MediaResponseDto[] = [
    'tender',
    'first-dance',
    'arriving',
    'dancing',
    'outside-church',
    'church',
    'getting-ready',
    'friends',
    'couple',
    'bw',
    'party1',
    'dance',
].map((name, index) => {
    const isVideo = name === 'first-dance' || name === 'arriving';
    const url = photoUrl(name);
    return storyMedia(`album-${name}`, {
        mediaUrl: url,
        thumbnailUrl: url,
        width: 700,
        height: 700,
        createdAt: daysAgo(index),
        ...(isVideo && { mediaType: 'VIDEO', mimeType: 'video/mp4', originalFilename: `${name}.mp4`, durationSeconds: 24 }),
    });
});

// Adults and children of the 17 replies that come: 47 and 17, as the design's cards say.
const PARTIES = [
    [3, 0],
    [3, 1],
    [2, 1],
    [2, 2],
    [2, 2],
    [4, 1],
    [2, 0],
    [3, 2],
    [4, 0],
    [2, 1],
    [1, 0],
    [3, 2],
    [4, 1],
    [4, 2],
    [2, 0],
    [4, 2],
    [2, 0],
] as const;

export function sampleReplies(locale: Locale) {
    const { replies, report: labels } = SAMPLE_TEXT[locale];
    const coming = [...replies.wrote, ...replies.coming.map((name) => [name, null] as const)].map(([name, notes], index) => {
        const [adults, children] = PARTIES[index];
        return { id: `c${index}`, name, notes, adults, children };
    });
    const declined = replies.declined.map((name, index) => ({
        id: `d${index}`,
        name,
        notes: index === 0 ? replies.declinedNote : null,
        adults: 0,
        children: 0,
    }));
    const people = coming.reduce((sum, { adults, children }) => sum + adults + children, 0);
    const adults = coming.reduce((sum, reply) => sum + reply.adults, 0);
    const base = { comingSessionIds: [], noAnswerSessionIds: [] };

    const rsvps: RsvpResponseDto[] = [...coming, ...declined].map((reply) => ({
        id: `rsvp-${reply.id}`,
        eventMemberId: `mem-${reply.id}`,
        attendanceStatus: reply.adults > 0 ? 'ATTENDING' : 'DECLINED',
        phone: null,
        adultCount: reply.adults,
        childCount: reply.children,
        notes: reply.notes,
        submittedAt: daysAgo(3),
        updatedAt: daysAgo(3),
        guestName: reply.name,
        replyOnly: false,
        email: null,
        possibleDuplicate: false,
    }));
    const members = [...coming, ...declined].map((reply) =>
        storyMember({ id: `mem-${reply.id}`, userId: `usr-${reply.id}`, displayName: reply.name, rsvpId: `rsvp-${reply.id}` }),
    );

    const report: RsvpReportDto = {
        reportType: 'STATISTICS',
        header: { eventTitle: SAMPLE_TEXT[locale].couple, eventTypeName: null, eventDate: '2027-08-07', generatedAt: new Date(NOW).toISOString() },
        totals: { responses: rsvps.length, people, adults, children: people - adults },
        categories: [
            { ...base, label: labels.coming, attending: true, people, responses: coming.length, percentOfPeople: 100 },
            { ...base, label: labels.declined, attending: false, people: 0, responses: declined.length, percentOfPeople: null },
        ],
        sessions: null,
        groups: null,
    };
    const rows = (list: typeof coming | typeof declined) =>
        list.map((reply) => ({
            rsvpId: `rsvp-${reply.id}`,
            name: reply.name,
            phone: null,
            adults: reply.adults,
            children: reply.children,
            notes: reply.notes,
        }));
    const fullList: RsvpReportDto = {
        ...report,
        reportType: 'FULL_LIST',
        categories: null,
        groups: [
            { ...base, label: labels.coming, attending: true, people, responses: coming.length, rows: rows(coming) },
            { ...base, label: labels.declined, attending: false, people: 0, responses: declined.length, rows: rows(declined) },
        ],
    };
    return { rsvps, members, report, fullList };
}

export const sampleWishes = (locale: Locale) =>
    SAMPLE_TEXT[locale].wishes.map(([guestName, message], index) => ({
        id: `wish-${index}`,
        eventId: STORY_EVENT_ID,
        authorMemberId: `mem-w${index}`,
        guestName,
        message,
        audio: null,
        createdAt: new Date(NOW - (index + 1) * 120_000).toISOString(),
        canDelete: true,
        highlighted: index === 0,
    }));
