import { http, HttpResponse, passthrough } from 'msw';

import type { Page } from '@/lib/api/pagination';
import type {
    AuthorDto,
    EventBillingResponseDto,
    EventDetailResponseDto,
    EventGiftAccountResponseDto,
    EventInvitationPreviewDto,
    EventMemberResponseDto,
    GiftCardResponseDto,
    GiftHandoverResponseDto,
    MediaResponseDto,
    PlaylistSuggestionLeaderboardDto,
    PostResponseDto,
    PrintPicksContextDto,
    QrLinkResponseDto,
    QrLinkStatsDto,
    RsvpResponseDto,
    UserResponseDto,
    WishAudioDto,
    WishbookBookDto,
    WishbookEntryResponseDto,
} from '@/lib/api/types';
import { RECENT_COMMENTS_SIZE } from '@/lib/comments';
import { demoEventTypeSlugFromKey } from '@/lib/demo/demoEventTypes';
import { demoGuestPagePath } from '@/lib/demo/demoRouting';
import type { DemoSession } from '@/lib/demo/demoSession';
import { type MockDb } from '@/lib/demo/mockDb';
import { buildDemoRsvpReport } from '@/lib/demo/rsvpReport';
import { isRsvpReportType } from '@/lib/rsvpReport';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

function toPage<T>(items: T[], page: number, size: number): Page<T> {
    const start = page * size;
    const content = items.slice(start, start + size);
    return { content, page: { size, number: page, totalElements: items.length, totalPages: Math.max(1, Math.ceil(items.length / size)) } };
}

// Bare-array list endpoints (members, modules, sessions, rsvps, stories, invitations,
// qr links, playlist suggestions, ...). `path` uses MSW's :param syntax and must contain
// an :eventId segment unless `filterByEventId` is false.
export function buildArrayHandlers<Schema extends Record<string, { id: string }[]>, K extends keyof Schema & string>(
    db: MockDb<{ [P in keyof Schema]: Schema[P][number] }>,
    collection: K,
    path: string,
    filterByEventId = true,
) {
    return [
        http.get(`${API_BASE_URL}${path}`, ({ params }) => {
            const all = db.list(collection);
            if (!filterByEventId) return HttpResponse.json(all);
            const eventId = params.eventId as string;
            return HttpResponse.json((all as { eventId?: string }[]).filter((r) => r.eventId === eventId));
        }),
    ];
}

// Page<T> list endpoints (posts, wishbook entries, media) — newest-first.
export function buildPageHandlers<Schema extends Record<string, { id: string }[]>, K extends keyof Schema & string>(
    db: MockDb<{ [P in keyof Schema]: Schema[P][number] }>,
    collection: K,
    path: string,
    pageSize: number,
) {
    return [
        http.get(`${API_BASE_URL}${path}`, ({ request, params }) => {
            const url = new URL(request.url);
            const page = Number(url.searchParams.get('page') ?? '0');
            const eventId = params.eventId as string;
            const items = (db.list(collection) as { eventId?: string; createdAt?: string }[])
                .filter((r) => r.eventId === eventId)
                .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
            return HttpResponse.json(toPage(items, page, pageSize));
        }),
    ];
}

// A single record by :id, with optional PATCH/DELETE.
export function buildDetailHandlers<Schema extends Record<string, { id: string }[]>, K extends keyof Schema & string>(
    db: MockDb<{ [P in keyof Schema]: Schema[P][number] }>,
    collection: K,
    path: string,
    options: { patch?: boolean; del?: boolean } = {},
) {
    const handlers = [
        http.get(`${API_BASE_URL}${path}`, ({ params }) => {
            const record = db.get(collection, params.id as string);
            return record ? HttpResponse.json(record) : new HttpResponse(null, { status: 404 });
        }),
    ];

    if (options.patch) {
        handlers.push(
            http.patch(`${API_BASE_URL}${path}`, async ({ params, request }) => {
                const body = (await request.json()) as Record<string, unknown>;
                const updated = db.update(collection, params.id as string, (record) => ({ ...record, ...body }));
                return updated ? HttpResponse.json(updated) : new HttpResponse(null, { status: 404 });
            }),
        );
    }

    if (options.del) {
        handlers.push(
            http.delete(`${API_BASE_URL}${path}`, ({ params }) => {
                db.remove(collection, params.id as string);
                return new HttpResponse(null, { status: 204 });
            }),
        );
    }

    return handlers;
}

// A create endpoint — `buildRecord` turns the request body into a full stored record
// (assigning an id, timestamps, and any denormalized fields the response DTO needs).
export function buildCreateHandler<Schema extends Record<string, { id: string }[]>, K extends keyof Schema & string>(
    db: MockDb<{ [P in keyof Schema]: Schema[P][number] }>,
    collection: K,
    path: string,
    buildRecord: (body: Record<string, unknown>) => Schema[K][number],
) {
    // The response body type can't be inferred through Schema's generic here — MSW's
    // http.post infers it from the resolver's return value, but Schema isn't concrete at
    // this factory's definition site. Widen to `never` rather than losing type safety on
    // `buildRecord`'s own signature above, which is where the real check matters.
    return http.post(`${API_BASE_URL}${path}`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        const record = db.create(collection, buildRecord(body));
        return HttpResponse.json(record as never, { status: 201 });
    });
}

// --- The demo session's handlers ---

// The only requests a demo session may send to the backend (guide §1). Everything else under
// /api is either served from the session's local store or blocked by the catch-all below.
export const DEMO_ALLOWED_BACKEND_PATHS = ['/api/config', '/api/demo/:eventTypeKey'] as const;

export const DEMO_BLOCKED_HEADER = 'x-storywall-demo-blocked';

let nextId = 0;
// Every prefix starts with `demo-`: isLocalDemoContentId tells the visitor's content apart by it.
function newId(prefix: string): string {
    nextId += 1;
    return `${prefix}-${Date.now()}-${nextId}`;
}

// What the demo calls the Terms and Guidelines in force. Nothing checks it: the uploads it goes with stay in the browser.
const DEMO_LEGAL_VERSION = 'demo';

// The demo hands out the demo event's own keepsake book, which the snapshot carries. A build the
// visitor starts can't really rebuild it, so it takes this long and ends in the same book.
const DEMO_BOOK_BUILD_MS = 2500;

// A text field of a multipart request, or null when it was left out.
function formText(form: FormData, name: string): string | null {
    const value = form.get(name);
    return typeof value === 'string' ? value : null;
}

function nowIso(): string {
    return new Date().toISOString();
}

function blockedResponse(request: Request) {
    console.error(`[demo] Blocked ${request.method} ${request.url} — demo sessions stay in this browser.`);
    return HttpResponse.json({ title: 'Not available in the demo', status: 501 }, { status: 501, headers: { [DEMO_BLOCKED_HEADER]: '1' } });
}

// Object URLs keep uploads in this browser (and out of localStorage). Outside a browser
// (tests) there is no object URL support, so fall back to a placeholder.
function localMediaUrl(file: File): string {
    return typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : `blob:demo/${file.name}`;
}

// A recording's length, read by decoding it as the backend would; 0 where the browser can't decode it
// (or outside a browser), and the player then shows the element's own duration.
async function clipDurationMs(audio: Blob): Promise<number> {
    const Context = globalThis.OfflineAudioContext;
    if (typeof Context !== 'function') return 0;
    try {
        const buffer = await new Context(1, 1, 44_100).decodeAudioData(await audio.arrayBuffer());
        return Math.round(buffer.duration * 1000);
    } catch {
        return 0;
    }
}

// A wish arrives as JSON, or as multipart with a recording (KAN-220): a `wish` JSON part and an
// `audio` file. The recording plays from an object URL in this tab, like every demo upload.
async function readWish(request: Request): Promise<{ wish: Record<string, unknown>; audio: WishAudioDto | null }> {
    if (!request.headers.get('content-type')?.includes('multipart/form-data')) {
        return { wish: (await request.json()) as Record<string, unknown>, audio: null };
    }
    const form = await request.formData();
    const wishPart = form.get('wish');
    const wish = wishPart instanceof Blob ? (JSON.parse(await wishPart.text()) as Record<string, unknown>) : {};
    const audioPart = form.get('audio');
    if (!(audioPart instanceof Blob)) return { wish, audio: null };
    const url = typeof URL.createObjectURL === 'function' ? URL.createObjectURL(audioPart) : 'blob:demo/voice-wish';
    return { wish, audio: { url, durationMs: await clipDurationMs(audioPart) } };
}

// The backend stores blank text as no text.
function wishText(value: unknown): string | null {
    return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

// Content a visitor creates as a member shows that member's picture and role, like its seeded content.
export function authorFromMember(member: EventMemberResponseDto | undefined): AuthorDto | null {
    if (!member) return null;
    return {
        memberId: member.id,
        displayName: member.displayName,
        nickname: member.nickname,
        role: member.role,
        avatarUrl: member.avatarUrl,
        roleKey: member.relationshipRole ?? null,
        customRole: member.customRelationshipRole ?? null,
    };
}

// `appOrigin` is this app's own origin, whose /api route handlers also reach the backend.
export function createDemoHandlers(session: DemoSession, appOrigin: string | null = globalThis.location?.origin ?? null) {
    const { db, eventId, viewerMemberId } = session;

    function authorForMember(memberId: string | null): AuthorDto | null {
        return authorFromMember(memberId ? db.get('members', memberId) : undefined);
    }

    function currentEvent(): EventDetailResponseDto | undefined {
        const event = db.get('events', eventId);
        if (!event) return undefined;
        const sessions = db.list('sessions');
        // Keep the event's own null when it has no sessions and none were added.
        return { ...event, modules: db.list('modules'), sessions: event.sessions === null && sessions.length === 0 ? null : sessions };
    }

    // The API keeps a post's commentCount and recentComments in step with its
    // comments. So does the local store, or the next feed read would undo the
    // visitor's own comment.
    function syncPostComments(postId: string, countChange: 1 | -1) {
        const recentComments = db
            .list('comments')
            .filter((comment) => comment.postId === postId)
            .sort((left, right) => left.createdAt.localeCompare(right.createdAt))
            .slice(-RECENT_COMMENTS_SIZE);
        db.update('posts', postId, (post) => ({ ...post, commentCount: Math.max(0, post.commentCount + countChange), recentComments }));
    }

    // The visitor's own account. Nothing to accept, so the Guidelines gate stays down.
    function me(): UserResponseDto {
        const createdAt = currentEvent()?.createdAt ?? nowIso();
        return {
            id: session.viewerUserId,
            email: null,
            emailVerified: true,
            firstName: db.get('members', viewerMemberId)?.displayName ?? null,
            lastName: null,
            profilePictureUrl: null,
            authProvider: 'LOCAL',
            isGuestAccount: false,
            status: 'ACTIVE',
            platformRole: 'USER',
            eventCreationLocked: false,
            createdAt,
            updatedAt: createdAt,
            deletedAt: null,
            locale: null,
            guidelinesAcceptanceRequired: false,
            currentGuidelinesVersion: null,
            termsAcceptanceRequired: false,
            currentTermsVersion: null,
        };
    }

    function billing(): EventBillingResponseDto {
        return {
            eventStatus: currentEvent()?.status ?? 'ACTIVE',
            planTierCode: session.usage.planTier,
            planTierName: session.planTierName,
            coverageOptionId: '',
            coverageMonths: 0,
            orders: [],
            addons: [],
            discount: null,
            storageTrimDueAt: null,
            plan: session.plan,
        };
    }

    // The snapshot carries no QR scan stats, so every link starts at zero.
    function qrLinkStats(): QrLinkStatsDto[] {
        return db.list('qrLinks').map((link) => ({
            qrLinkId: link.id,
            label: link.label,
            labelKey: link.labelKey,
            targetType: link.targetType,
            status: link.status,
            joinCount: 0,
            maxGuests: link.maxGuests,
            remainingSlots: link.maxGuests,
            lastJoinedAt: null,
            uploadCount: 0,
        }));
    }

    // The real /q/{token} and /invite/{token} pages ask the backend, which refuses a demo event's
    // links. Point them at the demo's own guest pages instead, so a scan opens the demo there.
    function withDemoPublicUrl(link: QrLinkResponseDto): QrLinkResponseDto {
        const page = link.targetType === 'MEDIA_UPLOAD' ? 'upload' : 'invite';
        return { ...link, publicUrl: `${appOrigin ?? ''}${demoGuestPagePath(demoEventTypeSlugFromKey(session.eventTypeKey), page)}` };
    }

    // The join link's invite preview, which the demo QR page reads for the event's date and place.
    // None for an event without a date: the preview always carries one.
    function invitationPreview(inviteToken: string): EventInvitationPreviewDto | undefined {
        const event = currentEvent();
        if (!event?.schedule.startAt || !event.schedule.timezone) return undefined;
        return {
            inviteToken,
            eventId,
            eventTitle: event.title,
            eventSubtitle: event.subtitle,
            eventDescription: event.description,
            eventStartAt: event.schedule.startAt,
            eventEndAt: event.schedule.endAt,
            eventTimezone: event.schedule.timezone,
            eventLocationName: event.location.name,
            coverMediaId: event.coverMedia?.id ?? null,
            coverMedia: event.coverMedia,
            theme: event.theme,
            firstName: null,
            lastName: null,
            email: null,
            expired: false,
            alreadyUsed: false,
            gift: null,
        };
    }

    // A wish written in the demo, from the wishbook page or the QR page. It stays in this browser.
    function createWish(wish: Record<string, unknown>, audio: WishAudioDto | null): WishbookEntryResponseDto {
        return db.create('wishbook', {
            id: newId('demo-wishbook'),
            eventId,
            authorMemberId: null,
            guestName: String(wish.guestName ?? 'Guest'),
            message: wishText(wish.message),
            audio,
            createdAt: nowIso(),
            canDelete: true,
            highlighted: null,
        });
    }

    // A QR upload has no account behind it: the media carries the name the scanner typed, if any.
    function createLocalMedia(file: File, anonymousUploaderName?: string | null): MediaResponseDto {
        const url = localMediaUrl(file);
        const isAnonymous = anonymousUploaderName !== undefined;
        return db.create('media', {
            id: newId('demo-local-media'),
            eventId,
            uploaderMemberId: isAnonymous ? null : viewerMemberId,
            anonymousUploaderName: anonymousUploaderName ?? null,
            storageKey: `demo/${file.name}`,
            mediaUrl: url,
            status: 'READY',
            thumbnailUrl: url,
            originalFilename: file.name,
            mimeType: file.type,
            mediaType: file.type.startsWith('video/') ? 'VIDEO' : 'IMAGE',
            fileSize: file.size,
            width: null,
            height: null,
            durationSeconds: null,
            metadata: {},
            createdAt: nowIso(),
            deletedAt: null,
        });
    }

    // The demo event is shown as one that was given as a gift, so the claim card has something to
    // print. Everything here lives for this visit only; nothing reaches a recipient.
    let gift: GiftHandoverResponseDto | null = null;
    let giftCancelled = false;

    function giftHandover(): GiftHandoverResponseDto {
        if (!gift) {
            const giver = db.list('members').find((member) => member.id !== viewerMemberId);
            gift = {
                status: 'ISSUED',
                recipientLabel: db.get('members', viewerMemberId)?.displayName ?? '',
                giverDisplayName: giver?.displayName ?? '',
                recipientEmail: null,
                token: newId('demo-gift'),
                cardIssuedAt: currentEvent()?.createdAt ?? nowIso(),
                claimedByDisplayName: null,
                claimedAt: null,
                ownershipTransfersAt: null,
                ownershipTransferredAt: null,
            };
        }
        return gift;
    }

    // A reissue kills the old card, as it does for real; the PIN is shown once, here too.
    function issueGiftCard(): GiftCardResponseDto {
        const token = newId('demo-gift');
        gift = { ...giftHandover(), token, cardIssuedAt: nowIso() };
        return { token, pin: String(Math.floor(100_000 + Math.random() * 900_000)) };
    }

    // A build the visitor started in this visit; it ends in the event's own book either way.
    let rebuild: { requestedAt: number } | null = null;

    function wishbookBook(): WishbookBookDto | null {
        const ready = session.wishbookBook;
        if (!ready || !rebuild) return ready;
        const requestedAt = new Date(rebuild.requestedAt).toISOString();
        if (Date.now() - rebuild.requestedAt < DEMO_BOOK_BUILD_MS) {
            return {
                ...ready,
                status: 'RUNNING',
                requestedAt,
                finishedAt: null,
                pageCount: null,
                entryCount: null,
                byteSize: null,
                downloadUrl: null,
            };
        }
        return { ...ready, requestedAt, finishedAt: new Date(rebuild.requestedAt + DEMO_BOOK_BUILD_MS).toISOString() };
    }

    // Songs the visitor marked as played on the live page, for this visit.
    const playedAt = new Map<string, string | null>();

    // Most-voted first, as the backend ranks them; a song marked played keeps its place.
    function playlistLeaderboard(): PlaylistSuggestionLeaderboardDto[] {
        return db
            .list('playlistSuggestions')
            .filter((suggestion) => suggestion.eventId === eventId)
            .sort((left, right) => right.upvoteCount - left.upvoteCount || left.createdAt.localeCompare(right.createdAt))
            .map(({ myVote: _myVote, ...suggestion }, index) => ({ ...suggestion, rank: index + 1, playedAt: playedAt.get(suggestion.id) ?? null }));
    }

    return [
        // --- Allowed backend calls ---
        http.get(`${API_BASE_URL}/api/config`, () => passthrough()),
        http.get(`${API_BASE_URL}/api/demo/:eventTypeKey`, () => passthrough()),
        // The map preview's short-link lookup only asks Google, never the backend.
        ...(appOrigin ? [http.get(`${appOrigin}/api/maps/resolve`, () => passthrough())] : []),
        // The QR cards' artwork is drawn by this app's own route, which asks for no account and
        // sends nothing about the visitor. Without it the card shows a broken picture.
        ...(appOrigin ? [http.get(`${appOrigin}/api/qr-card-artwork/:templateId/:version`, () => passthrough())] : []),
        // The live discount on the QR page's promo: public, the same for every visitor.
        ...(appOrigin ? [http.get(`${appOrigin}/api/discount-campaign`, () => passthrough())] : []),
        // Uploaded fonts, from this app's own route: public files, the same for every visitor.
        ...(appOrigin ? [http.get(`${appOrigin}/api/theme-fonts/:key/:file`, () => passthrough())] : []),
        // INVIART's cards on the Overview: public shop data, the same for every visitor.
        ...(appOrigin ? [http.get(`${appOrigin}/api/inviart/:eventType`, () => passthrough())] : []),

        // --- Me ---
        http.get(`${API_BASE_URL}/api/me`, () => HttpResponse.json(me())),
        // A language change saves nothing in the demo.
        http.patch(`${API_BASE_URL}/api/me`, () => HttpResponse.json(me())),
        // The demo host has no business profile.
        http.get(`${API_BASE_URL}/api/me/business-profile`, () => new HttpResponse(null, { status: 404 })),
        http.get(`${API_BASE_URL}/api/me/events`, () => HttpResponse.json(db.list('members').filter((m) => m.id === viewerMemberId))),

        // --- Live feed stream: useEventFeedStream skips the demo. If anything still asks, 404 stops its retries. ---
        http.post(`${API_BASE_URL}/api/events/:eventId/stream-token`, () => new HttpResponse(null, { status: 404 })),

        // --- Event detail and settings ---
        http.get(`${API_BASE_URL}/api/events/:eventId`, ({ params }) => {
            const event = params.eventId === eventId ? currentEvent() : undefined;
            return event ? HttpResponse.json(event) : new HttpResponse(null, { status: 404 });
        }),
        http.patch(`${API_BASE_URL}/api/events/:eventId`, async ({ params, request }) => {
            if (params.eventId !== eventId) return new HttpResponse(null, { status: 404 });
            const body = (await request.json()) as Record<string, unknown>;
            db.update('events', eventId, (event) => {
                // Only fields the response already has, so request-only keys don't leak into it.
                const known = Object.fromEntries(Object.entries(body).filter(([key]) => key in event));
                return { ...event, ...known, updatedAt: nowIso() };
            });
            return HttpResponse.json(currentEvent());
        }),
        http.get(`${API_BASE_URL}/api/events/:eventId/usage`, () => HttpResponse.json({ ...session.usage, planTierName: session.planTierName })),
        http.get(`${API_BASE_URL}/api/events/:eventId/billing`, () => HttpResponse.json(billing())),
        http.get(`${API_BASE_URL}/api/events/:eventId/upgrade-options`, () => HttpResponse.json([])),
        http.get(`${API_BASE_URL}/api/events/:eventId/extension-options`, () => HttpResponse.json([])),
        http.get(`${API_BASE_URL}/api/events/:eventId/withdrawals`, () => HttpResponse.json([])),

        // --- Vendors: the snapshot has none yet (KAN-321), so the section stays hidden ---
        http.get(`${API_BASE_URL}/api/events/:eventId/vendors`, () => HttpResponse.json([])),
        http.get(`${API_BASE_URL}/api/events/:eventId/print-picks`, () =>
            HttpResponse.json({ guestScope: 'OFF', photographers: [] } satisfies PrintPicksContextDto),
        ),
        http.get(`${API_BASE_URL}/api/events/:eventId/qr-links/stats`, () => HttpResponse.json(qrLinkStats())),
        // The designs the real event has, carried by the snapshot: the demo prints the same cards production does.
        http.get(`${API_BASE_URL}/api/events/:eventId/qr-card-templates`, () =>
            HttpResponse.json({ available: session.qrCardTemplates.length > 0, templates: session.qrCardTemplates }),
        ),

        // --- The designed invitation, with the fonts it is drawn with. Read only: saving one is blocked below like every other call without a mock ---
        http.get(`${API_BASE_URL}/api/events/:eventId/feed-layout`, () =>
            session.feedLayout ? HttpResponse.json(session.feedLayout) : new HttpResponse(null, { status: 404 }),
        ),
        http.get(`${API_BASE_URL}/api/invitation-fonts/files`, () => HttpResponse.json(session.invitationFonts)),
        http.get(`${API_BASE_URL}/api/invitation-typography-presets`, () => HttpResponse.json(session.typographyPresets)),

        // --- The gift the event was given as (gift mode), so the claim card can be printed here too ---
        http.get(`${API_BASE_URL}/api/events/:eventId/gift`, () =>
            giftCancelled ? new HttpResponse(null, { status: 404 }) : HttpResponse.json(giftHandover()),
        ),
        http.post(`${API_BASE_URL}/api/events/:eventId/gift/card`, () => HttpResponse.json(issueGiftCard())),
        http.put(`${API_BASE_URL}/api/events/:eventId/gift`, async ({ request }) => {
            const body = (await request.json()) as Record<string, unknown>;
            giftCancelled = false;
            gift = {
                ...giftHandover(),
                recipientLabel: String(body.recipientLabel ?? ''),
                giverDisplayName: String(body.giverDisplayName ?? ''),
                recipientEmail: (body.recipientEmail as string) ?? null,
            };
            return HttpResponse.json(gift);
        }),
        http.delete(`${API_BASE_URL}/api/events/:eventId/gift`, () => {
            gift = null;
            giftCancelled = true;
            return new HttpResponse(null, { status: 204 });
        }),

        // --- Gift account (one per event; absent when the module is off) ---
        http.get(`${API_BASE_URL}/api/events/:eventId/gift-account`, ({ params }) => {
            const account = db.list('giftAccounts').find((a) => a.eventId === params.eventId);
            return account ? HttpResponse.json(account) : new HttpResponse(null, { status: 404 });
        }),
        http.put(`${API_BASE_URL}/api/events/:eventId/gift-account`, async ({ params, request }) => {
            const body = (await request.json()) as Record<string, unknown>;
            const targetEventId = params.eventId as string;
            const existing = db.list('giftAccounts').find((a) => a.eventId === targetEventId);
            const record: EventGiftAccountResponseDto = {
                id: existing?.id ?? newId('demo-gift-account'),
                eventId: targetEventId,
                iban: String(body.iban ?? ''),
                accountHolder: String(body.accountHolder ?? ''),
                bankName: String(body.bankName ?? ''),
                note: (body.note as string) ?? null,
                updatedAt: nowIso(),
            };
            if (existing) db.update('giftAccounts', existing.id, () => record);
            else db.create('giftAccounts', record);
            return HttpResponse.json(record);
        }),
        http.delete(`${API_BASE_URL}/api/events/:eventId/gift-account`, ({ params }) => {
            const existing = db.list('giftAccounts').find((a) => a.eventId === params.eventId);
            if (existing) db.remove('giftAccounts', existing.id);
            return new HttpResponse(null, { status: 204 });
        }),

        // --- Members ---
        ...buildArrayHandlers(db, 'members', '/api/events/:eventId/members'),
        ...buildDetailHandlers(db, 'members', '/api/event-members/:id', { patch: true }),
        buildCreateHandler(db, 'members', '/api/event-members', (body) => ({
            id: newId('demo-member'),
            eventId,
            userId: null,
            invitationId: null,
            role: (body.role as EventMemberResponseDto['role']) ?? 'ATTENDEE',
            displayName: String(body.displayName ?? 'Guest'),
            nickname: (body.nickname as string) ?? null,
            relationshipRole: null,
            customRelationshipRole: null,
            isFeatured: Boolean(body.isFeatured),
            avatarUrl: null,
            joinedAt: nowIso(),
            rsvpId: null,
            createdAt: nowIso(),
            updatedAt: nowIso(),
            deletedAt: null,
        })),

        // --- Modules / sessions ---
        ...buildArrayHandlers(db, 'modules', '/api/events/:eventId/modules'),
        ...buildArrayHandlers(db, 'sessions', '/api/events/:eventId/sessions'),
        ...buildDetailHandlers(db, 'sessions', '/api/event-sessions/:id', { patch: true }),

        // --- Invitations / QR links (read-only in the demo; links open the demo's guest pages) ---
        ...buildArrayHandlers(db, 'invitations', '/api/events/:eventId/invitations'),
        http.get(`${API_BASE_URL}/api/events/:eventId/qr-links`, ({ params }) =>
            HttpResponse.json(
                db
                    .list('qrLinks')
                    .filter((link) => link.eventId === params.eventId)
                    .map(withDemoPublicUrl),
            ),
        ),

        // --- QR uploads (the demo upload page; files stay in this browser like every demo upload) ---
        http.post(`${API_BASE_URL}/api/qr/:token/media`, async ({ request }) => {
            const form = await request.formData();
            return HttpResponse.json(createLocalMedia(form.get('file') as File, formText(form, 'uploaderName')), { status: 201 });
        }),
        http.post(`${API_BASE_URL}/api/qr/:token/media/batch`, async ({ request }) => {
            const form = await request.formData();
            const uploaderName = formText(form, 'uploaderName');
            const created = (form.getAll('files') as File[]).map((file) => createLocalMedia(file, uploaderName));
            return HttpResponse.json({ created, failed: [] });
        }),

        // --- The demo QR page: the join link's preview, and a wish sent without an account ---
        http.get(`${API_BASE_URL}/api/event-invitations/:token/preview`, ({ params }) => {
            const preview = invitationPreview(params.token as string);
            return preview ? HttpResponse.json(preview) : new HttpResponse(null, { status: 404 });
        }),
        http.post(`${API_BASE_URL}/api/qr/:token/wishes`, async ({ request }) => {
            const { wish, audio } = await readWish(request);
            const record = createWish(wish, audio);
            return HttpResponse.json({ id: record.id, createdAt: record.createdAt }, { status: 201 });
        }),

        // --- Legal versions: the QR upload form sends back the versions the scanner accepted ---
        http.get(`${API_BASE_URL}/api/legal/documents/:document`, ({ params }) =>
            HttpResponse.json({ document: params.document, version: DEMO_LEGAL_VERSION, locale: 'en', markdown: '' }),
        ),
        http.get(`${API_BASE_URL}/api/legal/community-guidelines`, () =>
            HttpResponse.json({ version: DEMO_LEGAL_VERSION, locale: 'en', markdown: '' }),
        ),

        // --- RSVPs ---
        // Nothing counts the demo's visitors: each made-up guest opened the invitation twice.
        http.get(`${API_BASE_URL}/api/events/:eventId/invitation-visits`, () => HttpResponse.json({ visits: db.list('members').length * 2 })),

        http.get(`${API_BASE_URL}/api/events/:eventId/rsvps/report`, ({ request }) => {
            const reportType = new URL(request.url).searchParams.get('reportType') ?? '';
            const event = currentEvent();
            if (!isRsvpReportType(reportType) || !event) return new HttpResponse(null, { status: 400 });
            return HttpResponse.json(
                buildDemoRsvpReport({
                    members: db.list('members'),
                    rsvps: db.list('rsvps'),
                    event,
                    reportType,
                    locale: request.headers.get('Accept-Language') ?? 'en',
                }),
            );
        }),
        // RsvpResponseDto has no eventId field (only eventMemberId), so this list can't be
        // filtered by event the way the other collections are.
        ...buildArrayHandlers(db, 'rsvps', '/api/events/:eventId/rsvps', false),
        ...buildDetailHandlers(db, 'rsvps', '/api/rsvps/:id', { patch: true, del: true }),
        buildCreateHandler(db, 'rsvps', '/api/rsvps', (body) => ({
            id: newId('demo-rsvp'),
            eventMemberId: String(body.eventMemberId),
            attendanceStatus: (body.attendanceStatus as RsvpResponseDto['attendanceStatus']) ?? 'ATTENDING',
            phone: (body.phone as string) ?? null,
            adultCount: Number(body.adultCount ?? 0),
            childCount: Number(body.childCount ?? 0),
            notes: (body.notes as string) ?? null,
            submittedAt: nowIso(),
            updatedAt: nowIso(),
        })),

        // --- Wishbook ---
        // A visitor's own wishes are the ones written in this browser (the create handler's ids).
        http.get(`${API_BASE_URL}/api/events/:eventId/wishbook/mine`, ({ request }) => {
            const page = Number(new URL(request.url).searchParams.get('page') ?? '0');
            const items = db
                .list('wishbook')
                .filter((wish) => wish.id.startsWith('demo-wishbook'))
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
            return HttpResponse.json(toPage(items, page, 20));
        }),
        // Text left out stays as it was; a new recording replaces the stored one, removeAudio drops it.
        http.put(`${API_BASE_URL}/api/wishbook/:id`, async ({ params, request }) => {
            const { wish: body, audio } = await readWish(request);
            const updated = db.update('wishbook', params.id as string, (wish) => ({
                ...wish,
                message: body.message === undefined ? wish.message : wishText(body.message),
                audio: audio ?? (body.removeAudio === true ? null : wish.audio),
            }));
            return updated ? HttpResponse.json(updated) : new HttpResponse(null, { status: 404 });
        }),
        ...buildPageHandlers(db, 'wishbook', '/api/events/:eventId/wishbook', 20),
        http.get(`${API_BASE_URL}/api/events/:eventId/wishbook/count`, () => HttpResponse.json(db.list('wishbook').length)),
        // The keepsake book. 404, as the backend answers, when the demo event has none.
        http.get(`${API_BASE_URL}/api/events/:eventId/wishbook/book`, () => {
            const current = wishbookBook();
            return current ? HttpResponse.json(current) : new HttpResponse(null, { status: 404 });
        }),
        http.post(`${API_BASE_URL}/api/events/:eventId/wishbook/book`, () => {
            if (!session.wishbookBook) return new HttpResponse(null, { status: 404 });
            rebuild = { requestedAt: Date.now() };
            return HttpResponse.json(wishbookBook());
        }),
        http.post(`${API_BASE_URL}/api/events/:eventId/wishbook`, async ({ request }) => {
            const { wish, audio } = await readWish(request);
            return HttpResponse.json(createWish(wish, audio), { status: 201 });
        }),
        ...buildDetailHandlers(db, 'wishbook', '/api/wishbook/:id', { del: true }),

        // --- Media (uploads stay in this browser as object URLs) ---
        ...buildPageHandlers(db, 'media', '/api/events/:eventId/media', 30),
        ...buildDetailHandlers(db, 'media', '/api/medias/:id', { del: true }),
        http.get(`${API_BASE_URL}/api/events/:eventId/media/summary`, () => {
            const media = db.list('media');
            return HttpResponse.json({
                photoCount: media.filter((m) => m.mediaType === 'IMAGE').length,
                videoCount: media.filter((m) => m.mediaType === 'VIDEO').length,
            });
        }),
        http.post(`${API_BASE_URL}/api/events/:eventId/media`, async ({ request }) => {
            const form = await request.formData();
            return HttpResponse.json(createLocalMedia(form.get('file') as File), { status: 201 });
        }),
        http.post(`${API_BASE_URL}/api/events/:eventId/media/batch`, async ({ request }) => {
            const form = await request.formData();
            const created = (form.getAll('files') as File[]).map((file) => createLocalMedia(file));
            return HttpResponse.json({ created, failed: [] });
        }),

        // --- Posts ---
        ...buildPageHandlers(db, 'posts', '/api/events/:eventId/posts', 20),
        ...buildDetailHandlers(db, 'posts', '/api/posts/:id', { patch: true, del: true }),
        http.get(`${API_BASE_URL}/api/posts/:postId/media`, ({ params }) => HttpResponse.json(db.get('posts', params.postId as string)?.media ?? [])),
        buildCreateHandler(db, 'posts', '/api/posts', (body) => {
            const authorMemberId = typeof body.authorMemberId === 'string' ? body.authorMemberId : null;
            const mediaIds = (body.mediaIds as string[] | undefined) ?? [];
            return {
                id: newId('demo-post'),
                eventId,
                authorMemberId,
                author: authorForMember(authorMemberId),
                type: (body.type as PostResponseDto['type']) ?? 'TEXT',
                content: (body.content as string) ?? null,
                isPinned: Boolean(body.isPinned),
                media: db.list('media').filter((m) => mediaIds.includes(m.id)),
                commentCount: 0,
                recentComments: [],
                reactionCount: 0,
                reactionCounts: {},
                myReactionType: null,
                createdAt: nowIso(),
                updatedAt: nowIso(),
                deletedAt: null,
            };
        }),

        // --- Comments / reactions ---
        http.get(`${API_BASE_URL}/api/posts/:postId/comments`, ({ request, params }) => {
            const page = Number(new URL(request.url).searchParams.get('page') ?? '0');
            return HttpResponse.json(
                toPage(
                    db.list('comments').filter((c) => c.postId === params.postId),
                    page,
                    30,
                ),
            );
        }),
        http.post(`${API_BASE_URL}/api/comments`, async ({ request }) => {
            const body = (await request.json()) as Record<string, unknown>;
            const authorMemberId = typeof body.authorMemberId === 'string' ? body.authorMemberId : null;
            const comment = db.create('comments', {
                id: newId('demo-comment'),
                postId: String(body.postId),
                authorMemberId,
                author: authorForMember(authorMemberId),
                parentCommentId: (body.parentCommentId as string) ?? null,
                content: String(body.content ?? ''),
                createdAt: nowIso(),
                updatedAt: nowIso(),
                deletedAt: null,
            });
            syncPostComments(comment.postId, 1);
            return HttpResponse.json(comment, { status: 201 });
        }),
        ...buildDetailHandlers(db, 'comments', '/api/comments/:id'),
        http.delete(`${API_BASE_URL}/api/comments/:id`, ({ params }) => {
            const comment = db.get('comments', params.id as string);
            db.remove('comments', params.id as string);
            if (comment) syncPostComments(comment.postId, -1);
            return new HttpResponse(null, { status: 204 });
        }),
        http.get(`${API_BASE_URL}/api/posts/:postId/reactions`, ({ params }) => {
            const reactions = db.list('reactions').filter((r) => r.postId === params.postId);
            const reactionCounts: Record<string, number> = {};
            for (const r of reactions) reactionCounts[r.reactionType] = (reactionCounts[r.reactionType] ?? 0) + 1;
            return HttpResponse.json({
                reactionCount: reactions.length,
                reactionCounts,
                myReaction: reactions.find((r) => r.memberId === viewerMemberId) ?? null,
            });
        }),
        buildCreateHandler(db, 'reactions', '/api/reactions', (body) => ({
            id: newId('demo-reaction'),
            postId: String(body.postId),
            memberId: String(body.memberId),
            reactionType: String(body.reactionType),
            createdAt: nowIso(),
        })),
        ...buildDetailHandlers(db, 'reactions', '/api/reactions/:id', { del: true }),

        // --- Stories ---
        ...buildArrayHandlers(db, 'stories', '/api/events/:eventId/stories'),
        ...buildDetailHandlers(db, 'stories', '/api/stories/:id', { del: true }),
        buildCreateHandler(db, 'stories', '/api/stories', (body) => {
            const authorMemberId = typeof body.authorMemberId === 'string' ? body.authorMemberId : null;
            return {
                id: newId('demo-story'),
                eventId,
                authorMemberId,
                author: authorForMember(authorMemberId),
                mediaId: String(body.mediaId),
                caption: (body.caption as string) ?? null,
                songUrl: (body.songUrl as string) ?? null,
                expiresAt: (body.expiresAt as string) ?? new Date(Date.now() + 86_400_000).toISOString(),
                createdAt: nowIso(),
                deletedAt: null,
                viewedByCurrentUser: false,
            };
        }),
        http.post(`${API_BASE_URL}/api/stories/:id/views`, ({ params }) => {
            db.update('stories', params.id as string, (story) => ({ ...story, viewedByCurrentUser: true }));
            return HttpResponse.json({ id: newId('demo-story-view'), storyId: params.id, memberId: viewerMemberId, createdAt: nowIso() });
        }),

        // --- Playlist suggestions ---
        ...buildArrayHandlers(db, 'playlistSuggestions', '/api/events/:eventId/playlist-suggestions'),
        // The live list for the host or the DJ, and the tick that marks a song played.
        http.get(`${API_BASE_URL}/api/events/:eventId/playlist-suggestions/leaderboard`, () => HttpResponse.json(playlistLeaderboard())),
        http.patch(`${API_BASE_URL}/api/events/:eventId/playlist-suggestions/:id/played`, async ({ params, request }) => {
            const { played } = (await request.json()) as { played: boolean };
            playedAt.set(params.id as string, played ? nowIso() : null);
            const row = playlistLeaderboard().find((suggestion) => suggestion.id === params.id);
            return row ? HttpResponse.json(row) : new HttpResponse(null, { status: 404 });
        }),
        buildCreateHandler(db, 'playlistSuggestions', '/api/playlist-suggestions', (body) => ({
            id: newId('demo-suggestion'),
            eventId,
            authorMemberId: (body.authorMemberId as string) ?? null,
            title: String(body.title ?? ''),
            artist: (body.artist as string) ?? null,
            youtubeUrl: (body.youtubeUrl as string) ?? null,
            spotifyUrl: (body.spotifyUrl as string) ?? null,
            comment: (body.comment as string) ?? null,
            upvoteCount: 0,
            downvoteCount: 0,
            myVote: null,
            createdAt: nowIso(),
            deletedAt: null,
        })),

        // --- Guard: anything else aimed at the backend (or at this app's own /api routes, which
        // talk to the backend) never leaves the browser. Must stay last. ---
        http.all(`${API_BASE_URL}/api/*`, ({ request }) => blockedResponse(request)),
        ...(appOrigin && appOrigin !== API_BASE_URL ? [http.all(`${appOrigin}/api/*`, ({ request }) => blockedResponse(request))] : []),
    ];
}
