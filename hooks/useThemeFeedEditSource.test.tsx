import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useThemeFeedEditSource } from '@/hooks/useThemeFeedEditSource';
import { type AdminInvitationThemeDto, BLANK_THEME_DESIGN, blankThemeDocument } from '@/lib/adminInvitationThemes';
import { ApiError } from '@/lib/api/client';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { themeFeedStart } from '@/lib/themeFeedSections';

const mocks = vi.hoisted(() => ({ put: vi.fn(), get: vi.fn(), del: vi.fn(), postForm: vi.fn(), push: vi.fn() }));

vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, ...mocks } };
});
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));

const THEME_PATH = '/api/admin/invitation-themes/t1';

const stored = {
    id: 't1',
    eventType: 'GRADUATION',
    status: 'DRAFT',
    name: 'Garden',
    slug: 'garden',
    code: null,
    description: null,
    cardColor: '#AABBCC',
    seoTitle: null,
    seoDescription: null,
    ogImageAssetId: 'og',
    cardThumbAssetId: 'card',
    productPhotos: [],
    sortOrder: 0,
    design: { ...BLANK_THEME_DESIGN, backgrounds: { ...BLANK_THEME_DESIGN.backgrounds, top: { ...BLANK_THEME_DESIGN.backgrounds.top, desktop: { mediaId: 'bg' } } } },
    document: blankThemeDocument('GRADUATION', 'garden'),
    feedDocument: null,
    revision: 4,
    assets: ['bg', 'og', 'card'].map((assetId) => ({ assetId, url: `https://r2.test/${assetId}` })),
    updatedAt: '2026-12-22T10:00:00Z',
} as unknown as AdminInvitationThemeDto;

let client: QueryClient;
beforeEach(() => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    for (const mock of Object.values(mocks)) mock.mockReset();
    mocks.get.mockResolvedValue(stored);
    mocks.del.mockResolvedValue(undefined);
    mocks.put.mockImplementation((_path, body) => Promise.resolve({ ...stored, ...body, revision: body.revision + 1 }));
});

async function open() {
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useThemeFeedEditSource('t1'), { wrapper });
    await waitFor(() => expect(result.current.source).not.toBeNull());
    return result;
}

const requestOf = (source: NonNullable<ReturnType<typeof useThemeFeedEditSource>['source']>) => ({
    revision: 4,
    themeSlug: 'garden',
    document: source.layout.document,
});

describe('useThemeFeedEditSource', () => {
    it('opens a theme without a feed version on every section of its event type', async () => {
        const { source, feed } = (await open()).current;
        expect(source!.layout.document.sections.map((section) => section.type)).toEqual(themeFeedStart('GRADUATION').sections.map((section) => section.type));
        expect(source!.content).toEqual({ design: feed!.layout.theme, share: { imageId: 'og' }, card: { color: '#AABBCC', imageId: 'card' } });
    });

    it("has the public answer ready, so a draft theme's is never asked for", async () => {
        await open();
        expect(client.getQueryData(invitationThemeKeys.publicTheme('garden'))).toMatchObject({ slug: 'garden' });
        expect(mocks.get.mock.calls.map(([path]) => path)).toEqual([THEME_PATH]);
    });

    it('saves everything in one request to the theme, then deletes the files nothing uses', async () => {
        mocks.postForm.mockResolvedValueOnce({ assetId: 'new-bg', url: 'u' }).mockResolvedValueOnce({ assetId: 'dropped', url: 'u' });
        const { source } = (await open()).current;
        await source!.uploadImage(new Blob());
        await source!.sendPhoto(new FormData());
        const { design, share } = source!.content!;
        const content = {
            design: { ...design, backgrounds: { ...design.backgrounds, top: { ...design.backgrounds.top, desktop: { mediaId: 'new-bg' } } } },
            share,
            card: { color: null, imageId: null },
        };
        mocks.put.mockImplementationOnce((_path, body) => {
            expect(mocks.del).not.toHaveBeenCalled();
            return Promise.resolve({ ...stored, ...body, revision: 5 });
        });
        await act(async () => expect(await source!.save(requestOf(source!), content)).toEqual({ revision: 5 }));

        expect(mocks.put).toHaveBeenCalledOnce();
        const [path, body] = mocks.put.mock.calls[0];
        expect(path).toBe(THEME_PATH);
        expect(body).toMatchObject({ revision: 4, cardColor: null, cardThumbAssetId: null, ogImageAssetId: 'og', design: content.design });
        expect(body).not.toHaveProperty('feedDocument');
        expect(mocks.del.mock.calls.map(([url]) => url).sort()).toEqual(['bg', 'card', 'dropped'].map((id) => `${THEME_PATH}/assets/${id}`));
    });

    it('deletes nothing when the save is refused, and knows a stale one', async () => {
        const stale = new ApiError(409, { errorCode: 5201 });
        mocks.put.mockRejectedValue(stale);
        const { source } = (await open()).current;
        await act(() => expect(source!.save(requestOf(source!), { ...source!.content!, card: { color: null, imageId: null } })).rejects.toBe(stale));
        expect(source!.isStale(stale)).toBe(true);
        expect(mocks.del).not.toHaveBeenCalled();
    });
});
