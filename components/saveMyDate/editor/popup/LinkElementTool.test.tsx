import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { produce } from 'immer';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LinkElementTool } from '@/components/saveMyDate/editor/popup/LinkElementTool';
import type { LinkElement } from '@/lib/invitation/addedElements';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import en from '@/messages/en.json';

beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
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
    vi.unstubAllGlobals();
});

const settings = en.InvitationEditor.sectionSettings;
const link: LinkElement = { id: 'l1', kind: 'link', text: '', url: '' };

// The tool on a draft whose first section holds the link: each recipe it saves is applied to the draft.
function renderTool(element: LinkElement = link) {
    let document: InvitationDocument = produce(sampleDraftDocument(), (draft) => {
        draft.sections[0].elements.push(element);
    });
    const edit = vi.fn((recipe: (draft: InvitationDocument) => void) => {
        document = produce(document, recipe);
    });
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <LinkElementTool element={element} edit={edit as unknown as InvitationEditorState['edit']} />
        </NextIntlClientProvider>,
    );
    const saved = () => document.sections[0].elements.find((item) => item.id === element.id);
    return { edit, saved };
}

describe('LinkElementTool (KAN-337)', () => {
    it('shows what guests see while the text is empty, and saves the text typed on the button', () => {
        const { edit, saved } = renderTool();
        const label = screen.getByRole('textbox', { name: settings.buttonText });
        expect(label.dataset.placeholder).toBe(en.InvitationRenderer.linkFallback);
        expect(label.dataset.linkLabel).toBe('l1');

        label.textContent = '  Δείτε   το πρόγραμμα ';
        fireEvent.blur(label);
        expect(edit).toHaveBeenCalledTimes(1);
        expect(saved()).toEqual({ ...link, text: 'Δείτε το πρόγραμμα' });
        expect(label.textContent).toBe('Δείτε το πρόγραμμα');
    });

    it('saves nothing when the text is unchanged, and Escape puts it back', () => {
        const { edit } = renderTool({ ...link, text: 'Hi' });
        const label = screen.getByRole('textbox', { name: settings.buttonText });
        expect(label.textContent).toBe('Hi');
        label.focus();
        label.textContent = 'Changed';
        fireEvent.keyDown(label, { key: 'Escape' });
        fireEvent.blur(label);
        expect(label.textContent).toBe('Hi');
        expect(edit).not.toHaveBeenCalled();
    });

    it('greys an empty address and saves the one typed in its popup', () => {
        const { saved } = renderTool();
        const address = screen.getByRole('button', { name: settings.link });
        expect(address.hasAttribute('data-empty')).toBe(true);
        fireEvent.click(address);
        const field = screen.getAllByRole('textbox').find((box) => box.tagName === 'INPUT') as HTMLElement;
        fireEvent.change(field, { target: { value: 'example.com' } });
        fireEvent.click(screen.getByRole('button', { name: settings.done }));
        expect(saved()).toMatchObject({ kind: 'link', url: expect.stringContaining('example.com') });
    });

    it('deletes the button from its ✕, with no question', () => {
        const { saved } = renderTool();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sections.delete }));
        expect(saved()).toBeUndefined();
    });
});
