import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEditableTextRenderer } from '@/components/saveMyDate/editor/text/EditableTextContext';
import { InlineTextEditing } from '@/components/saveMyDate/editor/text/InlineTextEditing';
import { FaqSection } from '@/components/saveMyDate/invitation/sections/faq/FaqSection';
import { ProgramSection } from '@/components/saveMyDate/invitation/sections/info/ProgramSection';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { readText } from '@/lib/invitation/textEditing';
import en from '@/messages/en.json';

const media = (id: string) => `https://cdn.test/${id}`;
const ctx = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, media);
const faq = SAMPLE_SECTIONS.faq;
const program = SAMPLE_SECTIONS.program;

function EditedSections() {
    const renderText = useEditableTextRenderer();
    const edited = { ...ctx, renderText };
    return (
        <div className="smd-invitation">
            <FaqSection section={faq} contrast="normal" ctx={edited} />
            <ProgramSection section={program} contrast="normal" ctx={edited} />
        </div>
    );
}

// FAQ questions and answers and schedule rows open for typing in place, like every other text (KAN-279).
describe('list items in the editor', () => {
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

    it('folds a guest answer under its question button', () => {
        render(<FaqSection section={faq} contrast="normal" ctx={ctx} />);
        const question = screen.getByRole('button', { name: 'Υπάρχει πάρκινγκ;' });
        expect(question).toHaveAttribute('aria-expanded', 'false');
        expect(screen.getByText('Ναι.').closest('.faq-a')).not.toHaveClass('open');
    });

    it("draws a row's own toolbar style on top of the list's look", () => {
        const row = program.data.items[0];
        const styled = { ...program, textStyles: { [`items.${row.id}.label`]: { italic: true, color: '#aa3355' } } };
        render(<ProgramSection section={styled} contrast="normal" ctx={ctx} />);
        expect(screen.getByText(row.label)).toHaveStyle({ fontStyle: 'italic', color: '#aa3355' });
        expect(screen.getByText(row.time)).not.toHaveAttribute('style');
    });

    it('shows every answer and opens each text for typing', () => {
        const store = createInvitationEditorStore(SAMPLE_DOCUMENT);
        render(
            <NextIntlClientProvider locale="en" messages={en}>
                <InlineTextEditing store={store} document={SAMPLE_DOCUMENT} theme={SAMPLE_THEME}>
                    <EditedSections />
                </InlineTextEditing>
            </NextIntlClientProvider>,
        );

        // No fold: the question is a plain row, the answer shows.
        expect(screen.queryByRole('button', { expanded: false })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ναι.' }).closest('.faq-a')).toHaveClass('open');

        for (const name of ['Υπάρχει πάρκινγκ;', 'Ναι.', program.data.items[0].label]) {
            fireEvent.click(screen.getByRole('button', { name }));
            const active = document.querySelector('.smd-text-active')!;
            expect(active).toHaveAttribute('contenteditable', 'true');
            expect(screen.getByRole('toolbar', { name: 'Text tools' })).toBeInTheDocument();
            act(() => {
                fireEvent.keyDown(active, { key: 'Escape' });
            });
        }
        expect(readText(store.getState().document, { kind: 'field', sectionId: faq.id, path: 'items.q1.question' })?.text).toBe('Υπάρχει πάρκινγκ;');
    });
});
