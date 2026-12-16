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
            <ContactLinkTool
                target={{ sectionId: 's1', partner, key: 'phone', value: '', label: 'Phone', placeholder: '69XXXXXXXX' }}
                edit={edit as unknown as InvitationEditorState['edit']}
            >
                <span className="contact-icon-link" data-empty />
            </ContactLinkTool>
        </NextIntlClientProvider>,
    );
    return edit;
}

// A tap on the page, as a finger or a mouse makes it: press, release, then the click.
function tap(element: HTMLElement) {
    fireEvent.pointerDown(element, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerUp(element, { pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.click(element);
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

it('shows the grey hint in an empty field', () => {
    renderTool();
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }));
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', '69XXXXXXXX');
});

it('saves and closes when its own icon is tapped again', () => {
    const edit = renderTool();
    tap(screen.getByRole('button', { name: 'Instagram' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'instagram.com/us' } });
    tap(screen.getByRole('button', { name: 'Instagram' }));
    expect(edit).toHaveBeenCalledWith('contact-recipe');
    expect(screen.queryByRole('dialog')).toBeNull();
});

it('saves the open link before another icon opens its own', () => {
    const edit = renderTool();
    tap(screen.getByRole('button', { name: 'Instagram' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'instagram.com/us' } });
    tap(screen.getByRole('button', { name: 'Phone' }));
    expect(setContactLink).toHaveBeenCalledWith('s1', 'instagram', 'https://instagram.com/us');
    expect(edit).toHaveBeenCalledWith('contact-recipe');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: 'Phone' })).toBeInTheDocument();
});

function renderEmailTool(value = '') {
    const edit = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <ContactLinkTool
                target={{ sectionId: 's1', key: 'email', value, label: 'Email' }}
                edit={edit as unknown as InvitationEditorState['edit']}
            >
                <span className="contact-icon-link" data-empty />
            </ContactLinkTool>
        </NextIntlClientProvider>,
    );
    return edit;
}

it('refuses an email that is not one address and stays open with the error (KAN-333)', () => {
    const edit = renderEmailTool();
    fireEvent.click(screen.getByRole('button', { name: 'Email' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
    expect(edit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(en.InvitationEditor.sectionSettings.invalidLink)).toBeInTheDocument();
});

it('saves a valid email without its spaces, and an emptied one clears it', () => {
    renderEmailTool('old@b.gr');
    fireEvent.click(screen.getByRole('button', { name: 'Email' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' us@b.gr ' } });
    fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
    expect(setContactLink).toHaveBeenCalledWith('s1', 'email', 'us@b.gr');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Email' }));
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
    expect(setContactLink).toHaveBeenLastCalledWith('s1', 'email', '');
});
