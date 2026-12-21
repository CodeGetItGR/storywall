import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { FeedSectionHeightHandle } from '@/components/feed/edit/FeedSectionHeightHandle';
import { feedToolsRoom } from '@/lib/feedToolsRoom';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore, type InvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_DOCUMENT } from '@/lib/invitation/samples';
import en from '@/messages/en.json';

const LABEL = 'Drag to change the height. Double-tap to reset.';

// A date block with no saved height, and a photo 300 px tall.
const document: InvitationDocument = {
    ...SAMPLE_DOCUMENT,
    sections: SAMPLE_DOCUMENT.sections.map((section) => {
        if (section.id === 's-date') return { ...section, style: { ...section.style, minHeight: undefined, paddingY: undefined } };
        if (section.id === 's-photo') return { ...section, style: { ...section.style, minHeight: 300, paddingY: undefined } };
        return section;
    }),
};

const sectionIn = (store: InvitationEditorStore, id: string) => store.getState().document.sections.find((section) => section.id === id)!;

// A feed block as FeedEditBlock draws it, with the section's size on screen set by the test.
function Block({ store, id }: { store: InvitationEditorStore; id: string }) {
    const section = useStore(store, (state) => state.document.sections.find((item) => item.id === id)!);
    return (
        <div data-editor-section={id} className="relative">
            <section data-section-id={id}>
                <div className="section-inner" />
            </section>
            <FeedSectionHeightHandle section={section} edit={store.getState().edit} />
        </div>
    );
}

// onScreen: the section's height while editing, its tools room included.
function renderBlock(id: string, onScreen: number, content = 200) {
    const store = createInvitationEditorStore(document);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        return { height: this.dataset.sectionId === id ? onScreen : 0 } as DOMRect;
    });
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <Block store={store} id={id} />
        </NextIntlClientProvider>,
    );
    Object.defineProperty(window.document.querySelector(`[data-section-id="${id}"] .section-inner`), 'scrollHeight', { value: content });
    return { store, handle: screen.getByRole('slider', { name: LABEL }) };
}

function drag(handle: HTMLElement, dy: number) {
    act(() => {
        fireEvent.pointerDown(handle, { pointerId: 1, clientX: 100, clientY: 100 });
        fireEvent.pointerMove(handle, { pointerId: 1, clientX: 100, clientY: 100 + dy });
        fireEvent.pointerUp(handle, { pointerId: 1, clientX: 100, clientY: 100 + dy });
    });
}

function tap(handle: HTMLElement) {
    act(() => {
        fireEvent.pointerDown(handle, { pointerId: 1, clientX: 10, clientY: 10 });
        fireEvent.pointerUp(handle, { pointerId: 1, clientX: 10, clientY: 10 });
    });
}

describe('FeedSectionHeightHandle', () => {
    beforeEach(() => {
        // The last move of a drag is sent on release; frames never run here.
        vi.stubGlobal('requestAnimationFrame', () => 1);
        vi.stubGlobal('cancelAnimationFrame', () => {});
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe() {}
                disconnect() {}
            },
        );
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("reads out the height guests see, without the room for the block's tools", () => {
        // 56 px of padding for guests, 72 while editing: 16 px more on screen.
        const { handle } = renderBlock('s-date', 316);
        expect(handle).toHaveAttribute('aria-valuenow', '300');
        expect(handle).toHaveAttribute('aria-valuetext', '300 px');
    });

    it('saves the dragged height as guests see it, split evenly above and below the content', () => {
        const { store, handle } = renderBlock('s-date', 316);
        drag(handle, 100);
        expect(sectionIn(store, 's-date').style).toMatchObject({ minHeight: 400, paddingY: 100 });
    });

    it("keeps a photo's height from jumping by the tools room", () => {
        const { store, handle } = renderBlock('s-photo', 372);
        drag(handle, 50);
        expect(sectionIn(store, 's-photo').style.minHeight).toBe(350);
    });

    it('never shrinks a block past its content', () => {
        const { store, handle } = renderBlock('s-date', 316);
        drag(handle, -400);
        expect(sectionIn(store, 's-date').style).toMatchObject({ minHeight: 240, paddingY: 20 });
    });

    it('is one undo step, and Undo brings the height back', () => {
        const { store, handle } = renderBlock('s-date', 316);
        drag(handle, 100);
        expect(store.getState().past).toHaveLength(1);
        act(() => store.getState().undo());
        expect(sectionIn(store, 's-date').style.minHeight).toBeUndefined();
    });

    it('resets with a double tap', () => {
        const { store, handle } = renderBlock('s-date', 316);
        drag(handle, 100);
        tap(handle);
        tap(handle);
        expect(sectionIn(store, 's-date').style).not.toHaveProperty('minHeight');
        expect(sectionIn(store, 's-date').style).not.toHaveProperty('paddingY');
    });

    it('measures the box a change ends at, not one still in its reduced-motion transition', () => {
        // With reduced motion on, padding and min-height move over 1 ms: until then the block still has its old box. Only
        // with its transition turned off does it show where it ends.
        const store = createInvitationEditorStore(document);
        const observed: unknown[] = [];
        vi.stubGlobal(
            'ResizeObserver',
            class {
                observe(_target: Element, options?: unknown) {
                    observed.push(options);
                }
                disconnect() {}
            },
        );
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            if (this.dataset.sectionId !== 's-date') return { height: 0 } as DOMRect;
            if (this.style.transition !== 'none') return { height: 316 } as DOMRect;
            const section = sectionIn(store, 's-date');
            return { height: (section.style.minHeight ?? 300) + feedToolsRoom(section).extra } as DOMRect;
        });
        render(
            <NextIntlClientProvider locale="en" messages={en}>
                <Block store={store} id="s-date" />
            </NextIntlClientProvider>,
        );
        Object.defineProperty(window.document.querySelector('[data-section-id="s-date"] .section-inner'), 'scrollHeight', { value: 200 });
        const handle = screen.getByRole('slider', { name: LABEL });

        fireEvent.keyDown(handle, { key: 'ArrowUp', shiftKey: true });
        fireEvent.keyDown(handle, { key: 'ArrowUp', shiftKey: true });

        expect(sectionIn(store, 's-date').style).toMatchObject({ minHeight: 320, paddingY: 60 });
        expect(handle).toHaveAttribute('aria-valuenow', '320');
        // A change that is all padding leaves the content box as it was: the whole box is watched.
        expect(observed.at(-1)).toEqual({ box: 'border-box' });
    });

    it('sits on the bottom edge, on the right', () => {
        const { handle } = renderBlock('s-date', 316);
        expect(handle).toHaveClass('absolute', 'right-4', 'bottom-0', 'translate-y-1/2');
    });
});
