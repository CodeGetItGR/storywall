import type {
    AuthorDto,
    CommentResponseDto,
    DemoSnapshotDto,
    EventDetailResponseDto,
    EventGiftAccountResponseDto,
    EventInvitationResponseDto,
    EventMemberResponseDto,
    EventModuleResponseDto,
    EventSessionResponseDto,
    MediaResponseDto,
    PlaylistSuggestionResponseDto,
    PostResponseDto,
    QrLinkResponseDto,
    ReactionResponseDto,
    RsvpResponseDto,
    StoryResponseDto,
    WishbookEntryResponseDto,
} from '@/lib/api/types';
import { createMockDb, type MockDb } from '@/lib/demo/mockDb';

export type DemoSchema = {
    events: EventDetailResponseDto[];
    posts: PostResponseDto[];
    comments: CommentResponseDto[];
    reactions: ReactionResponseDto[];
    media: MediaResponseDto[];
    members: EventMemberResponseDto[];
    modules: EventModuleResponseDto[];
    sessions: EventSessionResponseDto[];
    rsvps: RsvpResponseDto[];
    stories: StoryResponseDto[];
    wishbook: WishbookEntryResponseDto[];
    invitations: EventInvitationResponseDto[];
    qrLinks: QrLinkResponseDto[];
    playlistSuggestions: PlaylistSuggestionResponseDto[];
    giftAccounts: EventGiftAccountResponseDto[];
};

export type DemoDb = MockDb<{ [K in keyof DemoSchema]: DemoSchema[K][number] }>;

export function demoStorageKey(eventTypeKey: string): string {
    return `storywall:demo:v3:${eventTypeKey}`;
}

// `snapshot` must already be rebased (see snapshotRebase.ts).
export function seedDemoSchema(snapshot: DemoSnapshotDto): DemoSchema {
    return {
        events: [snapshot.event],
        posts: snapshot.posts,
        comments: snapshot.comments,
        reactions: snapshot.reactions,
        media: snapshot.media,
        members: snapshot.members,
        modules: snapshot.event.modules,
        sessions: snapshot.event.sessions ?? [],
        rsvps: snapshot.rsvps,
        stories: snapshot.stories,
        wishbook: snapshot.wishbookEntries,
        invitations: [],
        qrLinks: snapshot.qrLinks,
        playlistSuggestions: snapshot.playlistSuggestions,
        giftAccounts: snapshot.giftAccount ? [snapshot.giftAccount] : [],
    };
}

// Media the visitor adds is only an object URL, which dies with the page — drop it (and
// whatever shows it) when restoring a saved demo, instead of rendering broken images.
export function isLocalMedia(media: Pick<MediaResponseDto, 'mediaUrl'>): boolean {
    return media.mediaUrl?.startsWith('blob:') ?? false;
}

// Everything a visitor adds gets a `demo-` id (mockHandlers' newId); the snapshot's ids never do.
export function isLocalDemoContentId(id: string): boolean {
    return id.startsWith('demo-');
}

export function dropLocalMedia(state: DemoSchema): DemoSchema {
    const localIds = new Set(state.media.filter(isLocalMedia).map((m) => m.id));
    if (localIds.size === 0) return state;

    return {
        ...state,
        media: state.media.filter((m) => !localIds.has(m.id)),
        posts: state.posts.map((post) => ({ ...post, media: post.media.filter((m) => !localIds.has(m.id)) })),
        stories: state.stories.filter((story) => !localIds.has(story.mediaId)),
    };
}

// Presigned URLs and the build time change on every snapshot even when nothing else did.
const VOLATILE_SNAPSHOT_KEYS = new Set(['snapshotAt', 'presignedUrlsValidUntil', 'mediaUrl', 'thumbnailUrl', 'avatarUrl', 'imageUrls']);

// cyrb53: a short, stable hash, so the saved version stays small.
function hashString(value: string): string {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < value.length; i++) {
        const ch = value.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

// Changes only when the demo's content does: another event, or an admin's edit. Must be taken
// from the snapshot as received, before rebasing, which moves every timestamp to "now".
export function demoContentVersion(snapshot: DemoSnapshotDto): string {
    return hashString(JSON.stringify(snapshot, (key, value: unknown) => (VOLATILE_SNAPSHOT_KEYS.has(key) ? undefined : value)));
}

// `contentVersion` is demoContentVersion() of the snapshot as received. A visitor's saved demo
// is kept only while it matches, so an admin's changes reach returning visitors too.
export function createDemoDb(eventTypeKey: string, snapshot: DemoSnapshotDto, contentVersion: string): DemoDb {
    return createMockDb<DemoSchema>(demoStorageKey(eventTypeKey), () => seedDemoSchema(snapshot), {
        version: contentVersion,
        hydrate: dropLocalMedia,
    });
}

function withFreshUrls(media: MediaResponseDto, fresh: Map<string, MediaResponseDto>): MediaResponseDto {
    const next = fresh.get(media.id);
    return next ? { ...media, mediaUrl: next.mediaUrl, thumbnailUrl: next.thumbnailUrl } : media;
}

function withFreshAvatar<T extends { author: AuthorDto | null }>(item: T, avatars: Map<string, string | null>): T {
    const author = item.author;
    if (!author || !avatars.has(author.memberId)) return item;
    return { ...item, author: { ...author, avatarUrl: avatars.get(author.memberId) ?? null } };
}

function hasStaleAvatar(item: { author: AuthorDto | null }, avatars: Map<string, string | null>): boolean {
    return Boolean(item.author && avatars.has(item.author.memberId));
}

// Swaps presigned URLs everywhere they are embedded: media by media id, and persona pictures
// (members' avatarUrl and every author's) by member id. Everything else the visitor changed is kept.
export function swapMediaUrls(db: DemoDb, fresh: Pick<DemoSnapshotDto, 'media' | 'members'>): void {
    const freshMedia = new Map(fresh.media.map((m) => [m.id, m]));
    const avatars = new Map(fresh.members.map((member) => [member.id, member.avatarUrl]));

    // One save for the whole swap: it touches nearly every record.
    db.batch(() => {
        for (const media of db.list('media')) {
            if (freshMedia.has(media.id)) db.update('media', media.id, (m) => withFreshUrls(m, freshMedia));
        }
        for (const post of db.list('posts')) {
            const staleMedia = post.media.some((m) => freshMedia.has(m.id));
            const staleAvatar = hasStaleAvatar(post, avatars) || post.recentComments.some((c) => hasStaleAvatar(c, avatars));
            if (staleMedia || staleAvatar) {
                db.update('posts', post.id, (p) => ({
                    ...withFreshAvatar(p, avatars),
                    media: p.media.map((m) => withFreshUrls(m, freshMedia)),
                    recentComments: p.recentComments.map((c) => withFreshAvatar(c, avatars)),
                }));
            }
        }
        for (const event of db.list('events')) {
            if (event.coverMedia && freshMedia.has(event.coverMedia.id)) {
                db.update('events', event.id, (e) => ({ ...e, coverMedia: e.coverMedia && withFreshUrls(e.coverMedia, freshMedia) }));
            }
        }
        for (const member of db.list('members')) {
            if (avatars.has(member.id)) db.update('members', member.id, (m) => ({ ...m, avatarUrl: avatars.get(m.id) ?? null }));
        }
        for (const comment of db.list('comments')) {
            if (hasStaleAvatar(comment, avatars)) db.update('comments', comment.id, (c) => withFreshAvatar(c, avatars));
        }
        for (const story of db.list('stories')) {
            const staleMedia = !!story.media && freshMedia.has(story.media.id);
            if (staleMedia || hasStaleAvatar(story, avatars)) {
                db.update('stories', story.id, (st) => ({
                    ...withFreshAvatar(st, avatars),
                    media: st.media && withFreshUrls(st.media, freshMedia),
                }));
            }
        }
    });
}

const HOUR_MS = 3_600_000;
// Every demo story is squeezed into this much of the recent past, so each stays live for at
// least another 12 hours of the visit.
const DEMO_STORY_WINDOW_MS = 12 * HOUR_MS;
const STORY_LIFETIME_MS = 24 * HOUR_MS;

// A demo is timeless, but stories expire a day after they're posted, and the tray hides expired
// ones. Rebasing alone can't help: a story the admin posted more than a day before the snapshot
// was already expired at snapshotAt, and a saved demo keeps the times it was first seeded with.
// So on every load, if the oldest story is older than the window, every story's age is scaled
// down to fit it, keeping their order, and each one expires a day after its new createdAt.
export function keepStoriesLive(db: DemoDb, now: Date = new Date()): void {
    const stories = db.list('stories');
    const nowMs = now.getTime();
    const ages = new Map(stories.map((s) => [s.id, Math.max(0, nowMs - Date.parse(s.createdAt))]));
    const oldest = Math.max(0, ...ages.values());
    const scale = oldest > DEMO_STORY_WINDOW_MS ? DEMO_STORY_WINDOW_MS / oldest : 1;

    db.batch(() => {
        for (const story of stories) {
            const createdAtMs = nowMs - Math.round((ages.get(story.id) ?? 0) * scale);
            const createdAt = new Date(createdAtMs).toISOString();
            if (scale === 1 && Date.parse(story.expiresAt) > nowMs) continue;
            db.update('stories', story.id, (s) => ({ ...s, createdAt, expiresAt: new Date(createdAtMs + STORY_LIFETIME_MS).toISOString() }));
        }
    });
}
