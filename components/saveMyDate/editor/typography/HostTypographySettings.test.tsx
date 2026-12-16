import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HostTypographySettings } from '@/components/saveMyDate/editor/typography/HostTypographySettings';
import { useHostTypography } from '@/hooks/useHostTypography';
import { useInvitationEditorStore } from '@/hooks/useInvitationEditorStore';
import { invitationTypographyPresetKeys } from '@/hooks/useInvitationTypographyPresets';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import en from '@/messages/en.json';

const PRESETS: TypographyPresetOption[] = [
    { id: 'classic', name: 'Classic', titleFont: 'Cinzel', bodyFont: 'Lora', buttonFont: null },
    { id: 'modern', name: 'Modern', titleFont: 'Montserrat', bodyFont: 'Lato', buttonFont: 'Lato' },
];

const NAMES = { id: 'e1', kind: 'text' as const, role: 'title' as const, text: 'Μαρία & Νίκος', style: {} };
const CONTACT = { ...SAMPLE_SECTIONS.contact, data: { ...SAMPLE_SECTIONS.contact.data, font: 'Pacifico' } };
const DOCUMENT = {
    ...SAMPLE_DOCUMENT,
    sections: [{ ...SAMPLE_SECTIONS.top, elements: [NAMES] }, SAMPLE_SECTIONS.date, CONTACT],
} as InvitationDocument;

let currentStore: InvitationEditorStore | undefined;

function Panel() {
    const editor = useInvitationEditorStore(DOCUMENT);
    useEffect(() => {
        currentStore = editor.store;
    }, [editor.store]);
    const typography = useHostTypography({ store: editor.store, document: editor.document, eventType: 'WEDDING' });
    return <HostTypographySettings pairings={typography} textColor="#4f4a3f" themeColors={[]} onTextColor={vi.fn()} />;
}

function renderPanel(presets: TypographyPresetOption[] | undefined = PRESETS) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    if (presets) client.setQueryData(invitationTypographyPresetKeys.list('WEDDING'), presets);
    render(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en}>
                <Panel />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    return { document: () => currentStore!.getState().document };
}

const contactFont = (document: InvitationDocument) => (document.sections[2].data as { font?: string }).font;

describe('HostTypographySettings', () => {
    afterEach(cleanup);

    it('lists the pairings above the text colour, each previewed on the invitation', () => {
        renderPanel();
        const group = screen.getByRole('radiogroup', { name: 'Font style' });
        const classic = screen.getByRole('radio', { name: 'Classic' });
        expect(group).toContainElement(classic);
        expect(classic).toHaveAttribute('aria-checked', 'false');
        const title = screen.getAllByText('Μαρία & Νίκος')[0];
        expect(title).toHaveStyle({ fontFamily: 'Cinzel' });
        expect(group.compareDocumentPosition(screen.getByText('Text color')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('sets the pairing for the whole invitation, clearing fonts set on single texts, and undo brings them back', () => {
        const { document } = renderPanel();
        fireEvent.click(screen.getByRole('radio', { name: 'Modern' }));

        expect(document().overrides.typographyPresetId).toBe('modern');
        expect(contactFont(document())).toBeUndefined();
        expect(screen.getByRole('radio', { name: 'Modern' })).toHaveAttribute('aria-checked', 'true');

        currentStore!.getState().undo();
        expect(document().overrides.typographyPresetId).toBeUndefined();
        expect(contactFont(document())).toBe('Pacifico');
    });

    it('leaves the choice out when the event type has no pairings', () => {
        renderPanel([]);
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(screen.getByText('Text color')).toBeInTheDocument();
    });
});
