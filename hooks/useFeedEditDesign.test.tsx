import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CIRCUS_EVENT_ID, circusEvent, circusLayout, circusSections, circusTheme } from '@/components/designs/feed/designedFeedData';
import { useFeedEditSession } from '@/hooks/useFeedEditSession';
import type { FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, feedLayoutKeys } from '@/lib/feedLayout';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';

const mocks = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, put: mocks.put, get: mocks.get } };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
// These read next-intl, which these tests do not provide.
vi.mock('@/hooks/useFeedStarterPrompt', () => ({ useFeedStarterPrompt: () => undefined }));
vi.mock('@/hooks/useSectionCopy', async () => {
    const { sectionCopy } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const copy = sectionCopy('el');
    return { useSectionCopy: () => copy };
});

const event = circusEvent();
const rose: InvitationThemePublicDto = {
    slug: 'rose',
    name: 'Rose',
    eventType: 'BAPTISM',
    design: SAMPLE_THEME,
    document: SAMPLE_DOCUMENT,
    assetUrls: {},
};
// A baptism on the plain page, with every section the circus draws but the game.
const plain: FeedLayoutDto = {
    themeSlug: null,
    revision: 3,
    document: defaultFeedLayout({ sections: circusSections().filter(({ type }) => type !== 'game') }),
    design: null,
    imageUrls: {},
    updatedAt: '2026-12-28T10:00:00Z',
};

let client: QueryClient;
function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
function open(saved: FeedLayoutDto) {
    client.setQueryData(feedLayoutKeys.detail(CIRCUS_EVENT_ID), saved);
    return renderHook(() => useFeedEditSession(event, vi.fn()), { wrapper }).result;
}
const game = ({ sections }: InvitationDocument) => sections.find(({ type }) => type === 'game');

beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } });
    client.setQueryData(invitationThemeKeys.publicTheme('rose'), rose);
    mocks.put.mockReset().mockResolvedValue({ revision: 4, updatedAt: '2026-12-28T10:05:00Z' });
    mocks.get.mockReset().mockImplementation(async (path: string) => {
        if (path === '/api/invitation-themes/to-tsirko?designs=true') return circusTheme;
        throw new Error(`unexpected ${path}`);
    });
});

// A design made of files in the feed's edit mode (KAN-363): held until Save, with the same undo as any other theme.
describe('picking a design made of files', () => {
    it('shows it at once with its game, and saves it on Save alone', async () => {
        const result = open(plain);
        expect(result.current.design).toBeNull();
        await act(() => result.current.pickInvitation('to-tsirko'));
        expect(result.current).toMatchObject({
            themeSlug: 'to-tsirko',
            dirty: true,
            design: { slug: 'to-tsirko', pack: circusTheme.pack, urls: circusTheme.assetUrls },
        });
        expect(result.current.document.themeId).toBe('design-circus');
        expect(game(result.current.document)).toMatchObject({ visible: true });
        expect(result.current.media(Object.keys(circusTheme.assetUrls)[0])).toBeDefined();
        expect(mocks.put).not.toHaveBeenCalled();

        await act(() => result.current.save());
        const [path, body] = mocks.put.mock.calls[0];
        expect(path).toBe(`/api/events/${CIRCUS_EVENT_ID}/feed-layout`);
        expect(body).toMatchObject({ revision: 3, themeSlug: 'to-tsirko', document: { themeId: 'design-circus' } });
        expect(invitationDocumentSchema.parse(body.document)).toEqual(body.document);
    });

    it('goes in one undo, with the game it brought, and comes back in one redo', async () => {
        const result = open(plain);
        const before = result.current.document;
        await act(() => result.current.pickInvitation('to-tsirko'));
        act(() => result.current.undo());
        expect(result.current).toMatchObject({ themeSlug: '', design: null, dirty: false });
        expect(result.current.document).toEqual(before);
        act(() => result.current.redo());
        expect(result.current).toMatchObject({ themeSlug: 'to-tsirko', design: { slug: 'to-tsirko' } });
        expect(game(result.current.document)).toBeDefined();
    });

    it('changes nothing when it is picked again', async () => {
        const result = open(circusLayout());
        expect(result.current).toMatchObject({ design: { slug: 'to-tsirko' }, dirty: false });
        await act(() => result.current.pickInvitation('to-tsirko'));
        expect(result.current).toMatchObject({ dirty: false, canUndo: false });
        await act(() => result.current.pickInvitation('rose'));
        await act(() => result.current.pickInvitation('to-tsirko'));
        const { document } = result.current;
        await act(() => result.current.pickInvitation('to-tsirko'));
        expect(result.current.document).toBe(document);
    });

    it.each([
        ['another theme', (session: ReturnType<typeof useFeedEditSession>) => session.pickInvitation('rose')],
        ['the plain page', (session: ReturnType<typeof useFeedEditSession>) => session.pickWall({ presetId: null, theme: null, applied: true })],
    ])('hides its game on %s, and shows it again when it is back', async (_name, leave) => {
        const result = open(circusLayout());
        client.setQueryData(invitationThemeKeys.publicTheme('to-tsirko'), circusTheme);
        const types = result.current.document.sections.map(({ type }) => type);
        await act(() => leave(result.current));
        expect(result.current.design).toBeNull();
        expect(game(result.current.document)).toMatchObject({ visible: false, hiddenByTheme: true });
        await act(() => result.current.pickInvitation('to-tsirko'));
        expect(game(result.current.document)).toMatchObject({ visible: true });
        expect(result.current.document.sections.map(({ type }) => type)).toEqual(types);
    });

    it("leaves the page as it was when this app can't read the design", async () => {
        mocks.get.mockResolvedValue({ ...circusTheme, pack: { format: 99 } });
        const result = open(plain);
        await act(() => result.current.pickInvitation('to-tsirko'));
        expect(result.current).toMatchObject({ themeSlug: '', design: null, dirty: false, switching: false });
    });
});
