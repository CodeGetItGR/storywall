import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedPostList } from '@/components/feed/FeedPostList';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import { useFeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import type { PartnerBrandingDto, PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { withPromptCard } from '@/lib/feed/promptCards';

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

    it('draws the prompt once, in its place', () => {
        const posts = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(post);
        render(
            <FeedPostList
                items={withPromptCard(withPartnerCards(posts, null), posts.length, false)}
                partnerBranding={null}
                eventId="e1"
                endsWithPost={false}
                prompt={<article>prompt</article>}
            />,
        );
        expect(drawn()).toEqual(['first post', 'prompt', 'post', 'post', 'post', 'post', 'post', 'post', 'post']);
    });
});

const promptEvent = { id: 'e-1', theme: null, eventType: 'WEDDING', modules: [], createdAt: '2026-01-01T00:00:00Z' } as never;

// The feed as FeedPageContent draws it for a host, newest post first.
function HostFeed({ ids }: { ids: string[] }) {
    const { pencil, ...edit } = useFeedPromptEdit(promptEvent, 'Show us', true);
    return (
        <FeedPostList
            items={withPromptCard(withPartnerCards(ids.map(post), null), ids.length, true)}
            partnerBranding={null}
            eventId="e1"
            endsWithPost={false}
            prompt={<FeedPromptPost author="Maria & Nikos" text="Show us" edit={edit} pencilRef={pencil} />}
        />
    );
}

describe('FeedPostList photo prompt while the host edits it', () => {
    afterEach(cleanup);

    // 3 posts: after post 1. Then one place down with a new post, and from after post 5 back up with the next one.
    it.each([
        ['goes one place down', ['c', 'b', 'a'], ['d', 'c', 'b', 'a'], 2],
        ['comes back up', ['g', 'f', 'e', 'd', 'c', 'b', 'a'], ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'], 1],
    ])('keeps the text box, its text and its focus when a new post comes in and the prompt %s', (_name, before, after, place) => {
        const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
        const { rerender } = render(<HostFeed ids={before} />, { wrapper });
        fireEvent.click(screen.getByRole('button', { name: 'FeedEditor.edit' }));
        const box = screen.getByRole('textbox') as HTMLTextAreaElement;
        fireEvent.change(box, { target: { value: 'The cake' } });

        rerender(<HostFeed ids={after} />);
        const cards = screen.getAllByRole('article');
        expect(cards.findIndex((card) => card.dataset.testid === 'feed-prompt-post')).toBe(place);
        expect(screen.getByRole('textbox')).toBe(box);
        expect(box.value).toBe('The cake');
        expect(document.activeElement).toBe(box);

        fireEvent.click(screen.getByRole('button', { name: 'InvitationEditor.cancel' }));
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'FeedEditor.edit' }));
    });
});
