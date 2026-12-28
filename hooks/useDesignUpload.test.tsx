import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { zipSync } from 'fflate';
import type { ChangeEvent, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDesignUpload } from '@/hooks/useDesignUpload';
import { api } from '@/lib/api/client';
import type { DesignFiles } from '@/lib/designs/compile/compileDesign';
import { circusFiles, smallDesign } from '@/lib/designs/compile/testDesign';
import { makeQueryClient } from '@/lib/queryClient';

vi.mock('@/lib/api/client', () => ({ api: { get: vi.fn(), post: vi.fn(), postForm: vi.fn() } }));

const THEMES = '/api/admin/invitation-themes';
const CIRCUS = { id: 'design-1', eventType: 'BAPTISM' };

// What the server has.
let assets: string[];
let fonts: object[];
let fileProblem: unknown;
const uploads: { path: string; file: File }[] = [];

const zip = (files: DesignFiles, name = 'to-tsirko.zip') => new File([zipSync(Object.fromEntries(files), { level: 0 })], name);
const picked = (file: File) => ({ currentTarget: { files: [file], value: 'C:\\fakepath\\x.zip' } }) as unknown as ChangeEvent<HTMLInputElement>;
const posted = (path: string) =>
    vi
        .mocked(api.post)
        .mock.calls.filter(([to]) => to === path)
        .map(([, body]) => body);

function renderUpload(design: typeof CIRCUS | null = null) {
    // The app's own: it keeps an answer for ten minutes.
    const client = makeQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const onSavedAction = vi.fn();
    return { onSavedAction, ...renderHook(() => useDesignUpload({ design, onSavedAction }), { wrapper }) };
}

async function check(result: { current: ReturnType<typeof useDesignUpload> }, file: File) {
    act(() => result.current.handleFileChange(picked(file)));
    expect(result.current.state).toEqual({ step: 'checking' });
    await waitFor(() => expect(result.current.state.step).not.toBe('checking'), { timeout: 10_000 });
}

beforeEach(() => {
    vi.stubGlobal('createImageBitmap', async () => ({ width: 100, height: 200, close: () => {} }));
    assets = [];
    fonts = [];
    fileProblem = null;
    uploads.length = 0;
    vi.mocked(api.get).mockImplementation(async (path: string) => {
        if (path === '/api/invitation-fonts/files') return fonts;
        if (path === THEMES) return [{ id: 'theme-1', slug: 'to-tsirko' }];
        return { ...CIRCUS, assets: assets.map((assetId) => ({ assetId })) };
    });
    vi.mocked(api.post).mockImplementation(async (path: string) => (path.endsWith('/designs') ? CIRCUS : { id: 'version-1', number: 1 }));
    vi.mocked(api.postForm).mockImplementation(async (path: string, body: FormData) => {
        if (fileProblem) throw fileProblem;
        uploads.push({ path, file: body.get('file') as File });
        assets.push(new URLSearchParams(path.split('?')[1]).get('assetId')!);
        return {};
    });
});
afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

describe('useDesignUpload', () => {
    it('makes the design from a first file, with every picture and a version', async () => {
        const { result, onSavedAction } = renderUpload();
        const file = zip(circusFiles());
        await check(result, file);
        expect(result.current.state).toEqual({ step: 'report', problems: [], fonts: [] });
        expect(result.current.fileName).toBe('to-tsirko.zip');
        expect(result.current.canSave).toBe(true);

        await act(async () => result.current.handleSave());
        await waitFor(() => expect(onSavedAction).toHaveBeenCalledWith('design-1', 1));
        // The slug its name gives is taken.
        expect(posted(`${THEMES}/designs`)).toEqual([{ name: 'Το τσίρκο', slug: 'to-tsirko-2', eventTypes: ['BAPTISM'] }]);
        const [version] = posted(`${THEMES}/design-1/versions`) as [{ pack: { pictures: object }; report: object; fileBytes: number }];
        expect(version).toMatchObject({ report: { errors: [], warnings: [] }, fileBytes: file.size });
        expect(assets.sort()).toEqual(Object.keys(version.pack.pictures).sort());
        for (const { path, file: picture } of uploads) {
            expect(path).toMatch(/\/design-1\/assets\?assetId=p-[0-9a-f]{20}$/);
            expect(picture.type).toBe('image/webp');
        }
    }, 20_000);

    it('sends only the pictures a design doesn’t have yet', async () => {
        const first = renderUpload(CIRCUS);
        await check(first.result, zip(smallDesign()));
        await act(async () => first.result.current.handleSave());
        await waitFor(() => expect(first.onSavedAction).toHaveBeenCalled());
        expect(uploads).toHaveLength(1);

        const files = new Map(smallDesign({ json: { pictures: { 'img/a.webp': { el: 'Α', en: 'A' }, 'img/b.png': { el: 'Β', en: 'B' } } } }));
        files.set('img/b.png', new Uint8Array([1, 2, 3]));
        const second = renderUpload(CIRCUS);
        await check(second.result, zip(files));
        await act(async () => second.result.current.handleSave());
        await waitFor(() => expect(second.onSavedAction).toHaveBeenCalled());
        expect(uploads.slice(1).map(({ file }) => [file.name, file.type])).toEqual([['b.png', 'image/png']]);
        expect(posted(`${THEMES}/designs`)).toEqual([]);
    });

    it('sends the card’s colour with the design and its picture with the version', async () => {
        const { result, onSavedAction } = renderUpload();
        await check(result, zip(smallDesign({ json: { card: { picture: 'img/a.webp', color: '#bfe3f2' } } })));
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(onSavedAction).toHaveBeenCalled());
        expect(posted(`${THEMES}/designs`)).toMatchObject([{ cardColor: '#bfe3f2' }]);
        expect(posted(`${THEMES}/design-1/versions`)).toMatchObject([{ cardPictureId: assets[0] }]);
    });

    it('says what is wrong and saves nothing', async () => {
        const { result } = renderUpload(CIRCUS);
        await check(result, new File(['a letter'], 'letter.zip'));
        expect(result.current.state).toEqual({ step: 'unreadable' });

        await check(result, zip(smallDesign({ css: '.a { behavior: url(x) }' })));
        expect(result.current.state).toMatchObject({ step: 'report', problems: [{ code: 'property' }] });
        expect(result.current.canSave).toBe(false);
        act(() => result.current.handleSave());
        expect(api.post).not.toHaveBeenCalled();
    });

    it('refuses a font nobody has until it is in the library', async () => {
        const design = smallDesign({ json: { fonts: { title: 'Balloon Greek', body: 'Playpen Sans' } } });
        const { result } = renderUpload();
        await check(result, zip(design));
        expect(result.current.state).toEqual({ step: 'report', problems: [], fonts: ['Balloon Greek'] });
        expect(result.current.canSave).toBe(false);

        fonts = [{ key: 'balloon', familyName: 'Balloon Greek', fallback: 'sans-serif', url: '/x.woff2' }];
        await check(result, zip(design));
        expect(result.current.canSave).toBe(true);
    });

    it('goes on from where a failed upload stopped, on the design it already made', async () => {
        const { result, onSavedAction } = renderUpload();
        await check(result, zip(smallDesign()));
        fileProblem = new Error('No connection');
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(result.current.state).toEqual({ step: 'failed', error: fileProblem }));
        expect(posted(`${THEMES}/design-1/versions`)).toEqual([]);
        expect(result.current.canSave).toBe(true);

        fileProblem = null;
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(onSavedAction).toHaveBeenCalledWith('design-1', 1));
        expect(posted(`${THEMES}/designs`)).toHaveLength(1);
    });

    it.each([
        ['another design', { name: 'Sea' }],
        ['a design for another event type', { eventTypes: ['WEDDING'] }],
    ])('makes a new design when %s is picked after a failed upload', async (_, json) => {
        const { result } = renderUpload();
        await check(result, zip(smallDesign()));
        fileProblem = new Error('No connection');
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(result.current.state.step).toBe('failed'));

        fileProblem = null;
        await check(result, zip(smallDesign({ json })));
        expect(result.current.state).toEqual({ step: 'report', problems: [], fonts: [] });
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(posted(`${THEMES}/designs`)).toHaveLength(2));
        expect(posted(`${THEMES}/designs`)[1]).toMatchObject('name' in json ? { name: 'Sea' } : { eventTypes: ['WEDDING'] });
    });

    it('goes back to the first design when its file is picked again after both failed', async () => {
        const { result, onSavedAction } = renderUpload();
        vi.mocked(api.post).mockImplementation(async (path: string, body) =>
            path.endsWith('/designs') ? { ...CIRCUS, id: `design-${(body as { name: string }).name}` } : { id: 'version-1', number: 1 },
        );
        fileProblem = new Error('No connection');
        for (const name of ['Circus', 'Sea']) {
            await check(result, zip(smallDesign({ json: { name } })));
            await act(async () => result.current.handleSave());
            await waitFor(() => expect(result.current.state.step).toBe('failed'));
        }

        fileProblem = null;
        await check(result, zip(smallDesign({ json: { name: 'Circus' } })));
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(onSavedAction).toHaveBeenCalledWith('design-Circus', 1));
        expect(posted(`${THEMES}/designs`)).toHaveLength(2);
    });

    it('makes one design however often Save is pressed', async () => {
        const { result, onSavedAction } = renderUpload();
        await check(result, zip(smallDesign()));
        await act(async () => {
            result.current.handleSave();
            result.current.handleSave();
        });
        await waitFor(() => expect(onSavedAction).toHaveBeenCalledTimes(1));
        expect(posted(`${THEMES}/designs`)).toHaveLength(1);
        expect(posted(`${THEMES}/design-1/versions`)).toHaveLength(1);
    });

    it('stops and says nothing once the drawer is gone', async () => {
        const { result, onSavedAction, unmount } = renderUpload(CIRCUS);
        await check(result, zip(smallDesign()));
        let letGo = () => {};
        vi.mocked(api.postForm).mockImplementation(() => new Promise((resolve) => (letGo = () => resolve({}))));
        await act(async () => result.current.handleSave());
        await waitFor(() => expect(api.postForm).toHaveBeenCalled());
        unmount();
        await act(async () => letGo());
        expect(posted(`${THEMES}/design-1/versions`)).toEqual([]);
        expect(onSavedAction).not.toHaveBeenCalled();
    });
});
