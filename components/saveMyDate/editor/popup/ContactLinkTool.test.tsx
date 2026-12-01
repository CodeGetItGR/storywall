import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ContactLinkTool } from '@/components/saveMyDate/editor/popup/ContactLinkTool';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import { setContactLink, setPartnerContactLink } from '@/lib/invitation/sectionSettingsEdits';
import en from '@/messages/en.json';

vi.mock('@/lib/invitation/sectionSettingsEdits', () => ({
    setContactLink: vi.fn(() => 'contact-recipe'),
    setPartnerContactLink: vi.fn(() => 'partner-recipe'),
}));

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
    vi.clearAllMocks();
});

function renderTool(partner?: 'partnerA') {
    const edit = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <ContactLinkTool
                target={{ sectionId: 's1', partner, key: 'instagram', value: '', label: 'Instagram' }}
                edit={edit as unknown as InvitationEditorState['edit']}
            >
                <span className="contact-icon-link" data-empty />
            </ContactLinkTool>
        </NextIntlClientProvider>,
    );
    return edit;
}

it("opens the link's field from its icon and saves it on Done (KAN-326)", () => {
    const edit = renderTool();
    fireEvent.click(screen.getByRole('button', { name: 'Instagram' }));
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'instagram.com/us' } });
    fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
    expect(setContactLink).toHaveBeenCalledWith('s1', 'instagram', 'https://instagram.com/us');
    expect(edit).toHaveBeenCalledWith('contact-recipe');
});

it("saves a partner's link on the couple contact section", () => {
    const edit = renderTool('partnerA');
    fireEvent.click(screen.getByRole('button', { name: 'Instagram' }));
    const field = screen.getByRole('textbox');
    fireEvent.change(field, { target: { value: 'instagram.com/us' } });
    fireEvent.blur(field);
    expect(setPartnerContactLink).toHaveBeenCalledWith('s1', 'partnerA', 'instagram', 'https://instagram.com/us');
    expect(edit).toHaveBeenCalledWith('partner-recipe');
});
