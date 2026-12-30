import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useDraftPhotoRoom } from '@/hooks/useDraftPhotoRoom';
import { useFeedPhotoUploads } from '@/hooks/useFeedPhotoUploads';
import { api, ApiError } from '@/lib/api/client';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { photoFieldSlot, type PhotoSlot, setSlotPhoto } from '@/lib/invitation/photoSlots';
import { photoUploadProblem, uploadCheckedPhoto } from '@/lib/invitation/photoUpload';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';

// jsdom draws no canvas: the photo goes as picked.
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));

const jpeg = () => new File(['x'], 'a.jpg', { type: 'image/jpeg' });
const gallery = (id: string, photos: string[]) => {
    const section = SAMPLE_SECTIONS.gallery as InvitationSection;
    return {
        ...section,
        id,
        elements: [],
        data: { ...section.data, images: photos.map((mediaId) => ({ source: 'media', mediaId })) },
    } as InvitationSection;
};
const couple = {
    ...(SAMPLE_SECTIONS.coupleProfiles as InvitationSection),
    id: 'couple',
    elements: [],
    data: { ...(SAMPLE_SECTIONS.coupleProfiles as InvitationSection).data, partnerA: { photo: { source: 'media', mediaId: 'face' } }, partnerB: {} },
} as unknown as InvitationSection;
const names = (count: number, prefix = 'p') => Array.from({ length: count }, (_, at) => `${prefix}${at}`);

// `others` photos in two galleries, and one of the couple's.
function setup(others: number, { status = 'DRAFT', themeImages = [] as string[], slug = '' } = {}) {
    const all = [...names(others), ...themeImages];
    const document = { ...defaultFeedLayout(), sections: [gallery('g1', all.slice(0, 9)), gallery('g2', all.slice(9)), couple] };
    const store = createInvitationEditorStore(document, slug);
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    if (slug)
        queryClient.setQueryData(invitationThemeKeys.publicTheme(slug), { slug, assetUrls: Object.fromEntries(themeImages.map((id) => [id, 'u'])) });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    const hook = renderHook(
        () => {
            const room = useDraftPhotoRoom({ status: status as 'DRAFT' }, store);
            return { room, photos: useFeedPhotoUploads({ eventId: 'e1', store, remember: () => {}, hasRoomIn: room?.hasRoomIn }) };
        },
        { wrapper },
    );
    return { ...hook, store };
}

const ADD: PhotoSlot = { kind: 'galleryAdd', sectionId: 'g2' } as PhotoSlot;
const REPLACE = photoFieldSlot('couple', 'partnerA.photo');
const EMPTY = photoFieldSlot('couple', 'partnerB.photo');

describe('useDraftPhotoRoom', () => {
    const post = vi.spyOn(api, 'postForm');
    beforeEach(() => {
        post.mockReset().mockResolvedValue({ mediaId: 'img-new', url: 'u', width: 1, height: 1 });
    });

    it('sends the 15th photo', async () => {
        const { result } = setup(13);
        await act(() => result.current.photos.upload(EMPTY, jpeg()));
        expect(post).toHaveBeenCalledTimes(1);
        expect(result.current.photos.issue).toBeNull();
    });

    it('refuses the 16th without sending it, and says so', async () => {
        const { result } = setup(14);
        await act(() => result.current.photos.upload(EMPTY, jpeg()));
        expect(post).not.toHaveBeenCalled();
        expect(result.current.photos.issue?.problem).toBe('draftFull');
        await act(() => result.current.photos.upload(ADD, jpeg()));
        expect(post).not.toHaveBeenCalled();
    });

    it('still changes a photo for another at the limit', async () => {
        const { result } = setup(14);
        await act(() => result.current.photos.upload(REPLACE, jpeg()));
        expect(post).toHaveBeenCalledTimes(1);
        expect(result.current.photos.issue).toBeNull();
    });

    it("doesn't count the theme's own images", async () => {
        const { result } = setup(12, { slug: 'rose', themeImages: ['img-t1', 'img-t2'] });
        await act(() => result.current.photos.upload(EMPTY, jpeg()));
        expect(post).toHaveBeenCalledTimes(1);
    });

    it('keeps out a photo that another one, sent meanwhile, left without room', async () => {
        const { result, store } = setup(13);
        post.mockImplementation(async () => {
            store.getState().edit(setSlotPhoto(ADD, { source: 'media', mediaId: 'other' }, { width: 1, height: 1 }));
            return { mediaId: 'img-new', url: 'u', width: 1, height: 1 };
        });
        await act(() => result.current.photos.upload(EMPTY, jpeg()));
        expect(post).toHaveBeenCalledTimes(1);
        expect(JSON.stringify(store.getState().document)).not.toContain('img-new');
        expect(result.current.photos.issue?.problem).toBe('draftFull');
    });

    it('refuses an extra photo of the block tools the same way', async () => {
        const upload = vi.fn(async () => ({ mediaId: 'x', url: 'u' }));
        const full = setup(14).result.current.room!;
        expect(await uploadCheckedPhoto(jpeg(), full.limited(upload))).toEqual({ image: null, problem: 'draftFull' });
        expect(upload).not.toHaveBeenCalled();
        const free = setup(13).result.current.room!;
        expect((await uploadCheckedPhoto(jpeg(), free.limited(upload))).problem).toBeNull();
    });

    it('sets no limit on a paid event', async () => {
        const { result } = setup(17, { status: 'ACTIVE' });
        expect(result.current.room).toBeNull();
        await act(() => result.current.photos.upload(EMPTY, jpeg()));
        expect(post).toHaveBeenCalledTimes(1);
    });

    it("reads the server's refusal as the same limit", () => {
        expect(photoUploadProblem(new ApiError(409, { errorCode: 5233 }))).toBe('draftFull');
    });
});
