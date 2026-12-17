import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { useFeedBlockActions } from '@/hooks/useFeedBlockActions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { createFeedModeSection } from '@/lib/feedSections';
import { MAX_SECTIONS } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };

const event = {
    id: 'e-1',
    eventType: 'WEDDING',
    sessions: [],
    schedule: { startAt: null, timezone: null },
    modules: [],
} as unknown as EventDetailResponseDto;
// Without Save my date: RSVP keeps its fixed place.
const OFF = { rsvpMoves: false };

function setup(extra: InvitationSection[] = [dressCode], on = event) {
    const base = defaultFeedLayout();
    const store = createInvitationEditorStore({ ...base, sections: [...base.sections, ...extra] });
    const hook = renderHook(() => {
        const document = useStore(store, (state) => state.document);
        return useFeedBlockActions(store, document, on, OFF);
    });
    return { store, ...hook };
}

// New sections' headings and hints read next-intl, which these tests do not provide: the real Greek messages stand in (KAN-294).
vi.mock('@/hooks/useSectionCopy', async () => {
    const { sectionCopy } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const copy = sectionCopy('el');
    return { useSectionCopy: () => copy };
});
vi.mock('@/hooks/useSectionHinter', async () => {
    const { sectionHinter } = await import('@/lib/invitation/__fixtures__/sectionStart');
    const hinter = sectionHinter('el', 'wedding');
    return { useSectionHinter: () => hinter };
});

describe('useFeedBlockActions', () => {
    it('hides and shows a block', () => {
        const { store, result } = setup();
        act(() => result.current.toggleVisible('feed-feedRsvp'));
        expect(store.getState().document.sections[2].visible).toBe(false);
        act(() => result.current.toggleVisible('feed-feedRsvp'));
        expect(store.getState().document.sections[2].visible).toBe(true);
    });

    it('asks before deleting, and never for a feed block', () => {
        const { result } = setup();
        act(() => result.current.askDelete('feed-feedDetails'));
        expect(result.current.remove.isOpen).toBe(false);
        act(() => result.current.askDelete('dress'));
        expect(result.current.remove.isOpen).toBe(true);
    });

    it('opens the add list and appends what was picked', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd('invitation'));
        expect(result.current.adding).toEqual({ kind: 'invitation', at: null });
        const type = result.current.addable[0];
        const before = store.getState().document.sections.length;
        act(() => result.current.add(type));
        expect(result.current.adding).toBeNull();
        expect(store.getState().document.sections).toHaveLength(before + 1);
        expect(store.getState().document.sections.some((section) => section.type === type)).toBe(true);
    });

    it('puts what was picked at the row the list was opened from', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd('invitation', { after: 'dress' }));
        act(() => result.current.add('faq'));
        const types = store.getState().document.sections.map((section) => section.type);
        expect(types.indexOf('faq')).toBe(types.indexOf('dressCode') + 1);
    });

    it("adds a module's block from its tile, and RSVP's own block", () => {
        const { store, result } = setup();
        act(() => result.current.openAdd('invitation', { after: 'dress' }));
        act(() => result.current.addModule('playlist'));
        const sections = store.getState().document.sections;
        const at = sections.findIndex((section) => section.id === 'dress');
        expect(sections[at + 1]).toMatchObject({ type: 'feedModule', data: { module: 'playlist' } });
        expect(result.current.adding).toBeNull();
    });

    it('leaves out the Add section row at the section limit', () => {
        expect(setup().result.current.showAdd).toBe(true);
        const full = Array.from({ length: MAX_SECTIONS - defaultFeedLayout().sections.length }, (_, index) => ({
            ...dressCode,
            id: `dress-${index}`,
        }));
        const { result } = setup(full);
        expect(result.current.addable).toEqual([]);
        expect(result.current.showAdd).toBe(false);
        expect(result.current.showAddFeed).toBe(false);
        act(() => result.current.openAdd('invitation'));
        act(() => result.current.openAdd('feed'));
        expect(result.current.adding).toBeNull();
    });

    it('lists the feed sections to add, and adds the photo prompt at the end', () => {
        const { result, store } = setup();
        expect(result.current.addableFeed).toEqual(['feedPrompt']);
        act(() => result.current.openAdd('feed'));
        expect(result.current.adding).toEqual({ kind: 'feed', at: null });
        act(() => result.current.add('feedPrompt'));
        expect(store.getState().document.sections.at(-1)).toMatchObject({ type: 'feedPrompt', data: { text: '' } });
        expect(result.current.adding).toBeNull();
        expect(result.current.addableFeed).toEqual([]);
    });

    it('adds each feed section once', () => {
        const { result, store } = setup();
        act(() => result.current.add('feedPrompt'));
        act(() => result.current.add('feedPrompt'));
        expect(store.getState().document.sections.filter((section) => section.type === 'feedPrompt')).toHaveLength(1);
    });

    it('has no row for feed sections once all are in', () => {
        const { result } = setup([createFeedModeSection('feedPrompt', () => 'p'), createFeedModeSection('feedPinned', () => 'pin')]);
        expect(result.current.showAddFeed).toBe(false);
        act(() => result.current.openAdd('feed'));
        expect(result.current.adding).toBeNull();
    });

    it("offers only the photo prompt, not today's schedule or Boy or Girl, even when the event has them (KAN-344)", () => {
        const full = {
            ...event,
            sessions: [{ id: 's', startAt: '2026-06-01T15:00:00Z' }],
            schedule: { startAt: '2026-06-01T15:00:00Z', timezone: 'Europe/Athens' },
            modules: [{ moduleKey: 'he_or_she', isAvailable: true, isEnabled: true }],
        } as unknown as EventDetailResponseDto;
        expect(setup([], full).result.current.addableFeed).toEqual(['feedPrompt']);
    });

    it('asks before deleting a feed section', () => {
        const { result, store } = setup([createFeedModeSection('feedPrompt', () => 'p')]);
        act(() => result.current.askDelete('p'));
        expect(result.current.remove.isOpen).toBe(true);
        act(() => result.current.remove.confirm());
        expect(store.getState().document.sections.some((section) => section.id === 'p')).toBe(false);
    });

    it('adds a spacer and a link button to the end of the block above the "+" (KAN-336, KAN-337)', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd('invitation', { after: 'dress' }));
        expect(result.current.elementKinds).toEqual(['spacer', 'link']);
        act(() => result.current.addElement('link'));
        expect(result.current.adding).toBeNull();
        const dress = () => store.getState().document.sections.find((section) => section.id === 'dress');
        expect(dress()?.elements.at(-1)).toMatchObject({ kind: 'link', text: '', url: '' });
        act(() => result.current.openAdd('invitation', { after: 'dress' }));
        act(() => result.current.addElement('spacer'));
        expect(dress()?.elements.at(-1)).toMatchObject({ kind: 'spacer', height: 40 });
    });

    it("offers no spacer or link without a host block above, nor in Feed mode's sheet", () => {
        const { store, result } = setup();
        act(() => result.current.openAdd('invitation'));
        expect(result.current.elementKinds).toEqual([]);
        const before = store.getState().document;
        act(() => result.current.addElement('spacer'));
        expect(store.getState().document).toBe(before);
        act(() => result.current.openAdd('feed', { after: 'dress' }));
        act(() => result.current.addElement('spacer'));
        expect(store.getState().document).toBe(before);
    });
});
