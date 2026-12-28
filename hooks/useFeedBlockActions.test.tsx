import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { useFeedBlockActions } from '@/hooks/useFeedBlockActions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { createFeedModeSection } from '@/lib/feedSections';
import type { FeedThemeSwitchTarget } from '@/lib/feedThemes';
import { MAX_SECTIONS } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };

const event = {
    id: 'e-1',
    title: '',
    eventType: 'WEDDING',
    sessions: [],
    schedule: { startAt: null, timezone: null },
    modules: [],
} as unknown as EventDetailResponseDto;
// Without Save my date: RSVP keeps its fixed place.
const OFF = { rsvpMoves: false };

const onAdded = vi.fn();
afterEach(() => onAdded.mockClear());

function setup(extra: InvitationSection[] = [dressCode], on = event, theme: FeedThemeSwitchTarget | null = null, hasGame = false) {
    const base = defaultFeedLayout();
    const store = createInvitationEditorStore({ ...base, sections: [...base.sections, ...extra] });
    const hook = renderHook(() => {
        const document = useStore(store, (state) => state.document);
        return useFeedBlockActions(store, document, on, OFF, onAdded, theme, hasGame);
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
    it('offers the game on a design that has one, and adds it (KAN-363)', () => {
        expect(setup().result.current.addable).not.toContain('game');
        const { store, result } = setup([dressCode], event, null, true);
        expect(result.current.addable).toContain('game');
        act(() => result.current.openAdd({ after: 'dress' }));
        act(() => result.current.add('game'));
        const { sections } = store.getState().document;
        expect(sections[sections.findIndex(({ id }) => id === 'dress') + 1].type).toBe('game');
        expect(result.current.addable).not.toContain('game');
    });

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
        act(() => result.current.openAdd());
        expect(result.current.adding).toEqual({ at: null });
        const type = result.current.addable[0];
        const before = store.getState().document.sections.length;
        act(() => result.current.add(type));
        expect(result.current.adding).toBeNull();
        expect(store.getState().document.sections).toHaveLength(before + 1);
        expect(store.getState().document.sections.some((section) => section.type === type)).toBe(true);
    });

    it('puts what was picked after the block selected when the list was opened', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd({ after: 'dress' }));
        act(() => result.current.add('faq'));
        const types = store.getState().document.sections.map((section) => section.type);
        expect(types.indexOf('faq')).toBe(types.indexOf('dressCode') + 1);
        // The editor selects it and brings it into view.
        expect(onAdded).toHaveBeenCalledExactlyOnceWith(store.getState().document.sections.find((section) => section.type === 'faq')?.id);
    });

    it("names the couple's sections after the event's title, when it is two names", () => {
        const couple = setup([dressCode], { ...event, title: 'Μαρία & Γιάννης' });
        act(() => couple.result.current.openAdd());
        act(() => couple.result.current.add('coupleProfiles'));
        const named = couple.store.getState().document.sections.find((section) => section.type === 'coupleProfiles');
        expect(named?.data).toMatchObject({ partnerA: { name: 'Μαρία', role: 'Η νύφη' }, partnerB: { name: 'Γιάννης', role: 'Ο γαμπρός' } });
        const party = setup([dressCode], { ...event, title: 'Ο γάμος μας' });
        act(() => party.result.current.openAdd());
        act(() => party.result.current.add('coupleProfiles'));
        const unnamed = party.store.getState().document.sections.find((section) => section.type === 'coupleProfiles');
        expect(unnamed?.data).toMatchObject({ partnerA: { name: '' }, partnerB: { name: '' } });
    });

    it("adds it in the look of the invitation's theme", () => {
        const faq = SAMPLE_SECTIONS.faq as InvitationSection;
        const green = { ...faq, style: { ...faq.style, background: { kind: 'color', color: '#dfe6d8' } } } as InvitationSection;
        const theme = { document: { ...defaultFeedLayout(), sections: [green] }, theme: SAMPLE_THEME, imageIds: new Set<string>() };
        const { store, result } = setup([dressCode], event, theme);
        act(() => result.current.openAdd());
        act(() => result.current.add('faq'));
        const added = store.getState().document.sections.find((section) => section.type === 'faq');
        expect(added?.style.background).toEqual({ kind: 'color', color: '#dfe6d8' });
    });

    it('adds right after the cover while it is selected', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd({ after: 'feed-feedCover' }));
        act(() => result.current.add('faq'));
        expect(
            store
                .getState()
                .document.sections.map((section) => section.type)
                .slice(0, 2),
        ).toEqual(['feedCover', 'faq']);
    });

    it("adds a module's block from its tile, and RSVP's own block", () => {
        const { store, result } = setup();
        act(() => result.current.openAdd({ after: 'dress' }));
        act(() => result.current.addModule('quiz_polls'));
        const sections = store.getState().document.sections;
        const at = sections.findIndex((section) => section.id === 'dress');
        expect(sections[at + 1]).toMatchObject({ type: 'feedModule', data: { module: 'quiz_polls' } });
        expect(result.current.adding).toBeNull();
    });

    it('turns + off at the section limit', () => {
        expect(setup().result.current.showAdd).toBe(true);
        const full = Array.from({ length: MAX_SECTIONS - defaultFeedLayout().sections.length }, (_, index) => ({
            ...dressCode,
            id: `dress-${index}`,
        }));
        const { result } = setup(full);
        expect(result.current.addable).toEqual([]);
        expect(result.current.showAdd).toBe(false);
        act(() => result.current.openAdd());
        expect(result.current.adding).toBeNull();
    });

    it('asks before deleting a feed section', () => {
        const { result, store } = setup([createFeedModeSection('feedPrompt', () => 'p')]);
        act(() => result.current.askDelete('p'));
        expect(result.current.remove.isOpen).toBe(true);
        act(() => result.current.remove.confirm());
        expect(store.getState().document.sections.some((section) => section.id === 'p')).toBe(false);
    });

    it('adds a spacer and a link button to the end of the selected block (KAN-336, KAN-337)', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd({ after: 'dress' }));
        expect(result.current.elementKinds).toEqual(['spacer', 'link']);
        act(() => result.current.addElement('link'));
        expect(result.current.adding).toBeNull();
        const dress = () => store.getState().document.sections.find((section) => section.id === 'dress');
        expect(dress()?.elements.at(-1)).toMatchObject({ kind: 'link', text: '', url: '' });
        act(() => result.current.openAdd({ after: 'dress' }));
        act(() => result.current.addElement('spacer'));
        expect(dress()?.elements.at(-1)).toMatchObject({ kind: 'spacer', height: 40 });
    });

    it('offers no spacer or link with nothing selected', () => {
        const { store, result } = setup();
        act(() => result.current.openAdd());
        expect(result.current.elementKinds).toEqual([]);
        const before = store.getState().document;
        act(() => result.current.addElement('spacer'));
        expect(store.getState().document).toBe(before);
    });
});
