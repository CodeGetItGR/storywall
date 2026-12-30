import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query';

import { mediaKeys, mediaListPath } from '@/hooks/useMedia';
import { rsvpKeys } from '@/hooks/useRsvps';
import { storyKeys } from '@/hooks/useStories';
import { endpoints } from '@/lib/api/endpoints';
import { normalizeList, type Page } from '@/lib/api/pagination';
import { serverGet, serverGetOrNull, serverModuleReadable, serverPublicCachedGet } from '@/lib/api/serverFetch';
import type {
    EventGiftAccountResponseDto,
    FeedLayoutDto,
    GuestOfferDto,
    HeOrSheViewDto,
    MediaResponseDto,
    PostResponseDto,
    RsvpResponseDto,
    RsvpSessionResponsResponseDto,
    StoryResponseDto,
    VendorRowDto,
    WishbookEntryResponseDto,
} from '@/lib/api/types';
import { prefetchAccessToken, resolveServerEventContext, resolveServerEventDetail } from '@/lib/auth/serverEventContext';
import { draftSetupEvent } from '@/lib/draftInvitation';
import { isModuleAvailable, readableModuleKeys } from '@/lib/eventLifecycle';
import { preloadBannerImage } from '@/lib/feed/bannerImage';
import { showsFeedEditor } from '@/lib/feedEditorRelease';
import { feedLayoutKeys } from '@/lib/feedLayout';
import { feedLayoutDrawsModule, feedLayoutTypographyPresetId } from '@/lib/feedModuleBlocks';
import { starterSections } from '@/lib/feedStarterSections';
import { giftAccountKeys } from '@/lib/giftAccount';
import { guestOfferKeys } from '@/lib/guestOffer';
import { HE_OR_SHE_MODULE, heOrSheKeys } from '@/lib/heOrShe';
import { NO_COPY } from '@/lib/invitation/newSection';
import { invitationTypographyPresetKeys, type TypographyPresetOption } from '@/lib/invitation/themeEditing';
import { postKeys, POSTS_PAGE_SIZE } from '@/lib/postQueries';
import { makeQueryClient } from '@/lib/queryClient';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { vendorKeys } from '@/lib/vendors';
import { WISHBOOK_PAGE_SIZE, wishbookKeys } from '@/lib/wishbook/queries';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';

import FeedPage from './PageClient';

type PageProps = { params: Promise<{ eventId: string }> };

async function prefetchPosts(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        if (!(await serverModuleReadable(eventId, 'posts', accessToken))) return;
        const firstPage = await serverGet<Page<PostResponseDto>>(`${endpoints.events.posts(eventId)}?page=0&size=${POSTS_PAGE_SIZE}`, accessToken);
        queryClient.setQueryData(postKeys.list(eventId), { pages: [firstPage], pageParams: [0] });
    } catch {
        // Best-effort — useEventPosts fetches normally on the client if this fails.
    }
}

// The Boy or Girl? prompt card sits at the top of the posts.
async function prefetchHeOrShe(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const [postsReadable, heOrSheReadable] = await Promise.all([
            serverModuleReadable(eventId, 'posts', accessToken),
            serverModuleReadable(eventId, HE_OR_SHE_MODULE, accessToken),
        ]);
        if (!postsReadable || !heOrSheReadable) return;
        const view = await serverGet<HeOrSheViewDto>(endpoints.events.heOrShe(eventId), accessToken);
        queryClient.setQueryData(heOrSheKeys.view(eventId), view);
    } catch {
        // Best-effort — useHeOrShe fetches normally on the client if this fails.
    }
}

// The guest offer card sits at the top of the posts, for guests only. 204 caches as null: no card.
async function prefetchGuestOffer(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const [context, postsReadable] = await Promise.all([resolveServerEventContext(eventId), serverModuleReadable(eventId, 'posts', accessToken)]);
        if (!context || context.isHost || !postsReadable) return;
        const offer = await serverGetOrNull<GuestOfferDto>(endpoints.events.guestOffer(eventId), accessToken);
        queryClient.setQueryData(guestOfferKeys.card(eventId), offer);
    } catch {
        // Best-effort — useGuestOffer fetches normally on the client if this fails.
    }
}

// The feed's saved layout (KAN-244), read by every member. 404 caches as null: the default layout.
async function prefetchFeedLayout(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const layout = await serverGetOrNull<FeedLayoutDto>(endpoints.events.feedLayout(eventId), accessToken);
        queryClient.setQueryData(feedLayoutKeys.detail(eventId), layout);
    } catch {
        // Best-effort — useFeedLayout fetches normally on the client if this fails.
    }
}

// The Gallery, Wishbook and Gifts blocks' content (KAN-299), when the saved layout draws them: the gallery's first page, and
// everyone's wishes for a host or the guest's own, and the gift account (404 caches as null: none yet). Also the vendor list, which the Vendors quick action shows by. The
// layout and the event are deduped with the reads above.
async function prefetchModuleBlocks(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const [layout, context] = await Promise.all([
            serverGetOrNull<FeedLayoutDto>(endpoints.events.feedLayout(eventId), accessToken),
            resolveServerEventContext(eventId),
        ]);
        const event = await resolveServerEventDetail(eventId);
        if (!context || !event) return;
        const readable = readableModuleKeys(event);
        // An unpaid invitation already shows its gift account; photos and wishes stay closed until it is paid.
        const drawn = draftSetupEvent(event);
        // Only which blocks show matters here, so no headings.
        const start = { sections: starterSections(drawn, NO_COPY) };
        const gallery = readable.has('gallery') && feedLayoutDrawsModule(layout, drawn, 'gallery', start);
        const wishbook = readable.has('wishbook') && feedLayoutDrawsModule(layout, drawn, 'wishbook', start);
        const gift = readableModuleKeys(drawn).has('wishlist') && feedLayoutDrawsModule(layout, drawn, 'wishlist', start);
        const wishesPath = `${context.isHost ? endpoints.events.wishbook(eventId) : endpoints.events.wishbookMine(eventId)}?page=0&size=${WISHBOOK_PAGE_SIZE}`;
        await Promise.all([
            gallery &&
                serverGet<Page<MediaResponseDto>>(mediaListPath(eventId, 'GUEST', 0), accessToken).then((page) =>
                    queryClient.setQueryData(mediaKeys.list(eventId), { pages: [page], pageParams: [0] }),
                ),
            wishbook &&
                serverGet<Page<WishbookEntryResponseDto>>(wishesPath, accessToken).then((page) =>
                    queryClient.setQueryData(context.isHost ? wishbookKeys.list(eventId) : wishbookKeys.mine(eventId), {
                        pages: [page],
                        pageParams: [0],
                    }),
                ),
            gift &&
                serverGetOrNull<EventGiftAccountResponseDto>(endpoints.events.giftAccount(eventId), accessToken).then((account) =>
                    queryClient.setQueryData(giftAccountKeys.event(eventId), account),
                ),
            readable.has('vendors') &&
                serverGet<VendorRowDto[]>(endpoints.events.vendors(eventId), accessToken).then((rows) =>
                    queryClient.setQueryData(vendorKeys.list(eventId), rows),
                ),
        ]);
    } catch {
        // Best-effort — useEventMedia, useWishbook / useMyWishes, useGiftAccount and useEventVendors fetch normally on the client if this fails.
    }
}

// The font pairings of the event type, when the saved layout names one (KAN-338): the Save my date blocks draw in its
// fonts from the first paint. The layout and the event are deduped with the reads above.
async function prefetchFeedTypography(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const [layout, event] = await Promise.all([
            serverGetOrNull<FeedLayoutDto>(endpoints.events.feedLayout(eventId), accessToken),
            resolveServerEventDetail(eventId),
        ]);
        if (!event || !feedLayoutTypographyPresetId(layout, draftSetupEvent(event))) return;
        const presets = await serverPublicCachedGet<TypographyPresetOption[]>(endpoints.invitationTypographyPresets(event.eventType), 300);
        queryClient.setQueryData(invitationTypographyPresetKeys.list(event.eventType), presets);
    } catch {
        // Best-effort — useInvitationTypographyPresets fetches normally on the client if this fails.
    }
}

// The guest's own reply and its session answers: the invitation's RSVP section shows them (useMemberInvitationRsvp).
async function prefetchOwnRsvp(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        const [context, event] = await Promise.all([resolveServerEventContext(eventId), resolveServerEventDetail(eventId)]);
        const rsvpId = context?.memberships.find((membership) => membership.eventId === eventId)?.rsvpId;
        if (!context || !event || !rsvpId || context.isHost) return;
        if (!isModuleAvailable(event.modules, 'rsvp') || !isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY)) return;
        const [rsvp, answers] = await Promise.all([
            serverGet<RsvpResponseDto>(endpoints.rsvps.byId(rsvpId), accessToken),
            serverGet<RsvpSessionResponsResponseDto[]>(endpoints.rsvps.sessionResponses(rsvpId), accessToken),
        ]);
        queryClient.setQueryData(rsvpKeys.detail(rsvpId), rsvp);
        queryClient.setQueryData(rsvpKeys.sessionResponses(rsvpId), normalizeList(answers).items);
    } catch {
        // Best-effort — useRsvp and useRsvpSessionResponses fetch normally on the client if this fails.
    }
}

// Starts the banner image, the feed's largest paint, with the page. The event detail is deduped with
// events/[eventId]/layout.tsx.
async function preloadBanner(eventId: string): Promise<void> {
    const event = await resolveServerEventDetail(eventId);
    if (event) preloadBannerImage(event);
}

async function prefetchStories(queryClient: QueryClient, eventId: string, accessToken: string): Promise<void> {
    try {
        if (!(await serverModuleReadable(eventId, 'stories', accessToken))) return;
        const stories = await serverGet<StoryResponseDto[]>(endpoints.events.stories(eventId), accessToken);
        queryClient.setQueryData(storyKeys.list(eventId), normalizeList(stories).items);
    } catch {
        // Best-effort — useEventStories fetches normally on the client if this fails.
    }
}

// Prefetches what the top of the feed shows: the first page of posts, the Boy or Girl? view for its
// prompt card, the guest offer card, the stories row and the saved feed layout, all at once. FeedPageBoundary then finds them cached and skips
// its skeletons. The saved layout's font pairing and the guest's own reply come with it. The event itself is already prefetched one level up by the (event) layout.
export default async function Page({ params }: PageProps) {
    const { eventId } = await params;
    const accessToken = await prefetchAccessToken();
    const queryClient = makeQueryClient();
    const feedEditor = showsFeedEditor();

    if (accessToken) {
        await Promise.all([
            preloadBanner(eventId),
            prefetchPosts(queryClient, eventId, accessToken),
            prefetchHeOrShe(queryClient, eventId, accessToken),
            prefetchStories(queryClient, eventId, accessToken),
            prefetchGuestOffer(queryClient, eventId, accessToken),
            feedEditor ? prefetchFeedLayout(queryClient, eventId, accessToken) : Promise.resolve(),
            feedEditor ? prefetchModuleBlocks(queryClient, eventId, accessToken) : Promise.resolve(),
            feedEditor ? prefetchOwnRsvp(queryClient, eventId, accessToken) : Promise.resolve(),
            feedEditor ? prefetchFeedTypography(queryClient, eventId, accessToken) : Promise.resolve(),
        ]);
    }

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <FeedEditorFlagProvider enabled={feedEditor}>
                <FeedPage params={params} />
            </FeedEditorFlagProvider>
        </HydrationBoundary>
    );
}
