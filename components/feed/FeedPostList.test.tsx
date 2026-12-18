import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedPostList } from '@/components/feed/FeedPostList';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import { useFeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import type { PartnerBrandingDto, PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { withPromptCards } from '@/lib/feed/promptCards';

vi.mock('@/components/feed/PostCard', () => ({
    PostCard: ({ isFirst, endsPage }: { isFirst?: boolean; endsPage?: boolean }) => (
        <article>{`${isFirst ? 'first ' : ''}post${endsPage ? ' end' : ''}`}</article>
    ),
}));
vi.mock('@/components/feed/PlaylistDigestCard', () => ({ PlaylistDigestCard: () => <article>digest</article> }));
vi.mock('@/components/feed/partner/PartnerFeedCard', () => ({ PartnerFeedCard: () => <article>partner</article> }));
vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}`, useLocale: () => 'el' }));
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api: { get: vi.fn(async () => []), put: vi.fn() } }));
vi.mock('@/hooks/useFeedStart', () => ({ useFeedStart: () => undefined }));
vi.mock('@/hooks/useUploadAccept', () => ({ useUploadAccept: () => ({ media: 'image/*' }) }));
vi.mock('@/providers/composer/ComposerContext', () => ({ useComposer: () => ({ canComposePost: true, openPostWithFiles: vi.fn() }) }));

const post = (id: string) => ({ id, type: 'TEXT', author: { memberId: 'm1' } }) as PostResponseDto;
const digest = { id: 'digest', type: 'PLAYLIST', author: null } as PostResponseDto;
const branding = { placement: { firstAfter: 2, every: 25 } } as PartnerBrandingDto;

const list = (posts: PostResponseDto[], partner: PartnerBrandingDto | null = null, endsWithPost = false) => (
    <FeedPostList items={withPartnerCards(posts, partner?.placement ?? null)} partnerBranding={partner} eventId="e1" endsWithPost={endsWithPost} />
);
const slotName = (slot: string) => <article>{slot}</article>;
const drawn = () => screen.getAllByRole('article').map((card) => card.textContent);

describe('FeedPostList', () => {
    afterEach(cleanup);

    it('marks only the first post', () => {
        render(list([post('a'), post('b'), post('c'), digest, post('d')], branding));
        expect(drawn()).toEqual(['first post', 'post', 'partner', 'post', 'digest', 'post']);
    });

    it('marks no post when another card comes first', () => {
        render(list([digest, post('a')]));
        expect(drawn()).toEqual(['digest', 'post']);
    });

    it('keeps the mark on the first post when more load', () => {
        const { rerender } = render(list([post('a')]));
        rerender(list([post('a'), post('b')]));
        expect(drawn()).toEqual(['first post', 'post']);
    });

    it('tells only the last post that it ends the page', () => {
        render(list([post('a'), post('b')], null, true));
        expect(drawn()).toEqual(['first post', 'post end']);
    });

    it('draws the prompt at each of its places, telling it which place it is', () => {
        const posts = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(post);
        render(
            <FeedPostList
                items={withPromptCards(withPartnerCards(posts, null), posts.length)}
                partnerBranding={null}
                eventId="e1"
                endsWithPost={false}
                prompt={slotName}
            />,
        );
        expect(drawn()).toEqual(['first post', 'post', 'prompt-2', 'post', 'post', 'post', 'post', 'post', 'prompt-7']);
    });
});

const promptEvent = { id: 'e-1', theme: null, eventType: 'WEDDING', modules: [], createdAt: '2026-01-01T00:00:00Z' } as never;

// The feed as FeedPageContent draws it for a host: 7 posts, so the prompt shows after posts 2 and 7, with one edit.
function HostFeed() {
    const posts = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(post);
    const { pencil, ...edit } = useFeedPromptEdit(promptEvent, 'Show us', true);
    function promptPost(slot: string) {
        return <FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} pencilRef={pencil} slot={slot} />;
    }
    return (
        <FeedPostList
            items={withPromptCards(withPartnerCards(posts, null), posts.length)}
            partnerBranding={null}
            eventId="e1"
            endsWithPost={false}
            prompt={promptPost}
        />
    );
}

function renderHostFeed() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    render(<HostFeed />, { wrapper });
    return () => screen.getAllByTestId('feed-prompt-post');
}

describe('FeedPostList photo prompt places', () => {
    afterEach(cleanup);

    it.each([0, 1])('opens only the tapped place (%i) and gives its own pencil focus back', (tapped) => {
        const places = renderHostFeed();
        expect(places()).toHaveLength(2);
        fireEvent.click(within(places()[tapped]).getByRole('button', { name: 'FeedEditor.edit' }));

        expect(screen.getAllByRole('textbox')).toHaveLength(1);
        const box = within(places()[tapped]).getByRole('textbox');
        expect(document.activeElement).toBe(box);
        const other = places()[1 - tapped];
        expect(within(other).getByText('Show us')).toBeTruthy();
        expect(within(other).queryByRole('button', { name: 'FeedEditor.edit' })).toBeNull();

        fireEvent.click(within(places()[tapped]).getByRole('button', { name: 'InvitationEditor.cancel' }));
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(screen.getAllByRole('button', { name: 'FeedEditor.edit' })).toHaveLength(2);
        expect(document.activeElement).toBe(within(places()[tapped]).getByRole('button', { name: 'FeedEditor.edit' }));
    });
});
