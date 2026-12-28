import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

// Made smaller is the same file here.
vi.mock('browser-image-compression', () => ({ default: async (file: File) => file }));

import { type FeedSheetOptions, useFeedBlockSheet } from '@/hooks/useFeedBlockSheet';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { createFeedModeSection } from '@/lib/feedSections';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import { groupsOfKind } from '@/lib/invitation/sectionSettings';
import type { SettingsPart } from '@/lib/settingsPreview';

const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };
const theme = wallThemeDesign(null);
const media = () => undefined;
const allParts: SettingsPart[] = ['cover', 'title', 'date', 'location', 'description'];
const gallery = { ...(SAMPLE_SECTIONS.gallery as InvitationSection), id: 'gallery' };
const prompt = createFeedModeSection('feedPrompt', () => 'prompt');
const pinned = createFeedModeSection('feedPinned', () => 'pinned');
const image = { mediaId: 'm1', url: 'https://cdn.example/m1.jpg', width: 10, height: 10 };
const photo = (name: string, type = 'image/jpeg') => new File(['x'], name, { type });

function setup(options: FeedSheetOptions = {}, look = theme) {
    const base = defaultFeedLayout();
    const store = createInvitationEditorStore({ ...base, sections: [...base.sections, dressCode, gallery, prompt, pinned] });
    const uploads = { uploadImage: vi.fn().mockResolvedValue(image), remember: vi.fn() };
    const hook = renderHook(() => {
        const document = useStore(store, (state) => state.document);
        return useFeedBlockSheet(store, document, look, media, [], allParts, uploads, options);
    });
    return { ...hook, store, uploads };
}

describe('useFeedBlockSheet', () => {
    it("opens a feed block's event parts", () => {
        const { result } = setup();
        act(() => result.current.openFor('feed-feedCover'));
        expect(result.current.section?.id).toBe('feed-feedCover');
        expect(result.current.parts).toEqual(['cover', 'title']);
    });

    it('offers no members-only setting where nobody can join', () => {
        const { result } = setup({ takesGuests: false });
        act(() => result.current.openFor('dress'));
        expect(result.current.membersOnly).toBeNull();
        const full = setup();
        act(() => full.result.current.openFor('dress'));
        expect(full.result.current.membersOnly).toBe(false);
    });

    it("opens a Save my date block's own groups", () => {
        const { result } = setup();
        act(() => result.current.openFor('dress'));
        expect(result.current.groups).toContain('dressCode');
        expect(result.current.scope?.mode).toBe('host');
        expect(result.current.parts).toEqual([]);
    });

    it('keeps what the host fills in, and no look, for a section a design made of files draws (KAN-363)', () => {
        const drawn = setup({ hasOwnLook: (section) => section.id === 'gallery' });
        act(() => drawn.result.current.openFor('gallery'));
        const { groups } = drawn.result.current;
        expect(groupsOfKind(groups, 'inputs')).toEqual(groups);
        const { result } = setup();
        act(() => result.current.openFor('gallery'));
        expect(groupsOfKind(result.current.groups, 'inputs')).toEqual(groups);
        expect(result.current.groups.length).toBeGreaterThan(groups.length);
    });

    it('gives an admin the effect and, when the theme has any, the transition of a Save my date section', () => {
        const { result } = setup({ admin: true }, SAMPLE_THEME);
        act(() => result.current.openFor('dress'));
        expect(result.current.groups).toEqual(expect.arrayContaining(['dressCode', 'effect', 'transition']));
        expect(result.current.groups).not.toContain('background');
        expect(result.current.scope).toMatchObject({ isAdmin: true, mode: 'admin' });
        act(() => result.current.openFor('feed-feedCover'));
        expect(result.current.groups).not.toContain('effect');

        const plain = setup({ admin: true }, { ...SAMPLE_THEME, transitions: [] });
        act(() => plain.result.current.openFor('dress'));
        expect(plain.result.current.groups).not.toContain('transition');
    });

    it('never gives a host the effect or the transition', () => {
        const { result } = setup({}, SAMPLE_THEME);
        act(() => result.current.openFor('dress'));
        expect(result.current.groups).not.toContain('effect');
        expect(result.current.groups).not.toContain('transition');
        expect(result.current.scope?.isAdmin).toBe(false);
    });

    it("tells a block where the event's schedule is changed (KAN-326)", () => {
        const { result } = setup({ eventId: 'e-1' });
        act(() => result.current.openFor('dress'));
        expect(result.current.scope?.eventFieldLinks?.schedule).toBe('/events/e-1/tools/schedule');
        const plain = setup();
        act(() => plain.result.current.openFor('dress'));
        expect(plain.result.current.scope?.eventFieldLinks).toBeNull();
    });

    it('uploads photos to the feed and remembers each one', async () => {
        const { result, uploads } = setup();
        act(() => result.current.openFor('gallery'));
        expect(result.current.groups).toEqual(['galleryPhotos', 'galleryLayout']);
        await expect(result.current.scope!.uploadImage(new Blob())).resolves.toEqual(image);
        expect(uploads.remember).toHaveBeenCalledWith(image);
    });

    it('gives a block a pencil only when it has something to set', () => {
        const { result } = setup();
        const rsvp = defaultFeedLayout().sections[2];
        expect(result.current.hasSettings(rsvp)).toBe(result.current.groupsOf(rsvp).length > 0);
    });

    it("opens the photo prompt for its line, and keeps what's typed", () => {
        const { result } = setup();
        expect(result.current.promptText).toBeNull();
        act(() => result.current.openFor('prompt'));
        expect(result.current.promptText).toBe('');
        expect(result.current.membersOnly).toBeNull();
        act(() => result.current.setPromptText('Show us'));
        expect(result.current.promptText).toBe('Show us');
    });

    it('opens Pinned photos to add, order and remove its photos', async () => {
        const { result, uploads } = setup();
        expect(result.current.hasSettings(pinned)).toBe(true);
        expect(result.current.pinned).toBeNull();
        act(() => result.current.openFor('pinned'));
        expect(result.current.pinned).toEqual([]);
        await act(() => result.current.addPinned(photo('a.jpg')));
        await act(() => result.current.addPinned(photo('b.jpg')));
        const [first, second] = result.current.pinned!;
        expect(first.image).toEqual({ source: 'media', mediaId: 'm1' });
        expect(first.id).not.toBe(second.id);
        expect(uploads.remember).toHaveBeenCalledWith(image);
        act(() => result.current.movePinned(second.id, first.id));
        expect(result.current.pinned!.map((photo) => photo.id)).toEqual([second.id, first.id]);
        act(() => result.current.removePinned(second.id));
        expect(result.current.pinned!.map((photo) => photo.id)).toEqual([first.id]);
    });

    it('says when a pinned photo is uploading', async () => {
        const { result, uploads } = setup();
        let finish: (value: typeof image) => void = () => undefined;
        uploads.uploadImage.mockReturnValue(new Promise<typeof image>((resolve) => (finish = resolve)));
        act(() => result.current.openFor('pinned'));
        let adding: Promise<void> | undefined;
        act(() => void (adding = result.current.addPinned(photo('a.jpg'))));
        expect(result.current.pinnedUploading).toBe(true);
        await act(async () => {
            finish(image);
            await adding;
        });
        expect(result.current.pinnedUploading).toBe(false);
    });

    it('keeps the photos when an upload fails', async () => {
        const { result, uploads } = setup();
        uploads.uploadImage.mockRejectedValue(new Error('offline'));
        act(() => result.current.openFor('pinned'));
        await act(() => result.current.addPinned(photo('a.jpg')));
        expect(result.current.pinned).toEqual([]);
        expect(result.current.pinnedUploading).toBe(false);
        expect(result.current.pinnedProblem).toBe('failed');
    });

    it('sends no pinned photo of the wrong type, says why, and takes the message away on the next try', async () => {
        const { result, uploads } = setup();
        act(() => result.current.openFor('pinned'));
        await act(() => result.current.addPinned(photo('a.gif', 'image/gif')));
        expect(result.current.pinnedProblem).toBe('type');
        expect(uploads.uploadImage).not.toHaveBeenCalled();
        await act(() => result.current.addPinned(photo('a.jpg')));
        expect(result.current.pinnedProblem).toBeNull();
        expect(result.current.pinned).toHaveLength(1);
    });

    it('says why a pinned photo is too big, only on Pinned photos', async () => {
        const { result } = setup();
        const big = photo('big.jpg');
        Object.defineProperty(big, 'size', { value: 10 * 1024 * 1024 + 1 });
        act(() => result.current.openFor('pinned'));
        await act(() => result.current.addPinned(big));
        expect(result.current.pinnedProblem).toBe('size');
        act(() => result.current.openFor('dress'));
        expect(result.current.pinnedProblem).toBeNull();
    });

    it("opens today's schedule and Boy or Girl for their text colour (KAN-279)", () => {
        const { result } = setup();
        expect(result.current.hasSettings(createFeedModeSection('feedSchedule'))).toBe(true);
        expect(result.current.hasSettings(createFeedModeSection('feedHeOrShe'))).toBe(true);
        expect(result.current.hasSettings(prompt)).toBe(true);
    });

    it('closes', () => {
        const { result } = setup();
        act(() => result.current.openFor('dress'));
        act(() => result.current.close());
        expect(result.current.section).toBeNull();
    });

    it("gives a Graduation event's cover its graduates above its event parts, and a Wedding's cover none", () => {
        const graduation = setup({ eventType: 'GRADUATION' }).result;
        act(() => graduation.current.openFor('feed-feedCover'));
        expect(graduation.current.groups).toEqual(['coverGraduates']);
        expect(graduation.current.parts).toEqual(['cover', 'title']);

        const wedding = setup({ eventType: 'WEDDING' }).result;
        act(() => wedding.current.openFor('feed-feedCover'));
        expect(wedding.current.groups).toEqual([]);
    });

    it('opens one item of the block, and forgets it on the next open', () => {
        const { result } = setup({ eventType: 'GRADUATION' });
        act(() => result.current.openFor('feed-feedCover', 'g-new'));
        expect(result.current.scope?.openItemId).toBe('g-new');
        act(() => result.current.openFor('feed-feedCover'));
        expect(result.current.scope?.openItemId).toBeNull();
    });

    it('starts open on the block edit mode was started for', () => {
        const { result } = setup({ eventType: 'GRADUATION', startOn: 'feed-feedCover' });
        expect(result.current.section?.id).toBe('feed-feedCover');
        expect(result.current.groups).toContain('coverGraduates');
    });
});
