import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemeStep } from '@/components/event/create/wizard/theme/ThemeStep';
import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { invitationThemeChoice } from '@/lib/feedThemes';
import messages from '@/messages/en.json';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/components/event/create/EventThemeStep', () => ({ EventThemeStep: () => <div data-testid="wall-themes" /> }));
vi.mock('@/components/common/ProtectedImage', () => ({ ProtectedImage: () => null }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: '' } }));
vi.mock('@/components/event/create/wizard/theme/ThemePreviewModal', () => ({
    ThemePreviewModal: ({ slug, name, onPick }: { slug: string | null; name: string; onPick: (slug: string) => void }) => {
        function pick() {
            if (slug !== null) onPick(slug);
        }
        return (
            <div data-testid="preview" data-slug={slug ?? ''} data-name={name}>
                {slug !== null && (
                    <button type="button" onClick={pick}>
                        Pick
                    </button>
                )}
            </div>
        );
    },
}));

function option(slug: string, label: string, selected: boolean): ThemeRadioOption {
    return {
        id: invitationThemeChoice(slug),
        presetId: invitationThemeChoice(slug),
        label,
        backgroundColor: '#ffffff',
        illustrationUrl: null,
        titleColor: null,
        headingFont: null,
        titleFontFamily: null,
        neutralSwatch: true,
        selected,
    };
}

const NAMES: Record<string, string> = { 'gamos-001': 'Γάμος 001', 'gamos-002': 'Γάμος 002' };

function setup({ uses = true, isLoading = false, error = '' } = {}) {
    const select = vi.fn();
    form.current = {
        title: 'Μαρία & Γιάννης',
        error,
        saveMyDateThemes: {
            uses,
            available: uses,
            isLoading,
            options: [option('gamos-001', 'Γάμος 001', true), option('gamos-002', 'Γάμος 002', false)],
            pickedSlug: 'gamos-001',
            select,
            nameOf: (slug: string) => NAMES[slug] ?? slug,
            fontFaces: '',
        },
    };
    render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <ThemeStep />
        </NextIntlClientProvider>,
    );
    return { select };
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('ThemeStep (wizard)', () => {
    it('shows the wall themes when the plan has no Save my date themes', () => {
        setup({ uses: false });
        expect(screen.getByRole('heading', { level: 1, name: 'Choose a look' })).toBeInTheDocument();
        expect(screen.getByTestId('wall-themes')).toBeInTheDocument();
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(screen.queryByTestId('preview')).toBeNull();
    });

    it('shows the Save my date themes, one picked, each with a Preview button', () => {
        setup();
        expect(screen.queryByTestId('wall-themes')).toBeNull();
        expect(screen.getByRole('radiogroup', { name: 'Choose a look' })).toBeInTheDocument();
        const radios = screen.getAllByRole('radio');
        expect(radios).toHaveLength(2);
        expect(radios[0]).toHaveAttribute('aria-checked', 'true');
        expect(radios[1]).toHaveAttribute('aria-checked', 'false');
        expect(screen.getByRole('button', { name: 'Preview Γάμος 001' })).toHaveTextContent('Preview');
        expect(screen.getByRole('button', { name: 'Preview Γάμος 002' })).toBeInTheDocument();
    });

    it('opens the preview, and Pick theme picks that theme and closes it', () => {
        const { select } = setup();
        expect(screen.getByTestId('preview')).toHaveAttribute('data-slug', '');
        fireEvent.click(screen.getByRole('button', { name: 'Preview Γάμος 002' }));
        expect(screen.getByTestId('preview')).toHaveAttribute('data-slug', 'gamos-002');
        expect(screen.getByTestId('preview')).toHaveAttribute('data-name', 'Γάμος 002');
        expect(select).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Pick' }));
        expect(select).toHaveBeenCalledWith(invitationThemeChoice('gamos-002'));
        expect(screen.getByTestId('preview')).toHaveAttribute('data-slug', '');
        // The name stays while the modal closes.
        expect(screen.getByTestId('preview')).toHaveAttribute('data-name', 'Γάμος 002');
    });

    it('moves between the cards with the arrow keys, passing over the Preview buttons', () => {
        setup();
        const [first, second] = screen.getAllByRole('radio');
        act(() => first.focus());
        fireEvent.keyDown(first, { key: 'ArrowRight' });
        expect(second).toHaveFocus();
        fireEvent.keyDown(second, { key: 'ArrowDown' });
        expect(first).toHaveFocus();
    });

    it('shows the loading state while the themes load', () => {
        setup({ isLoading: true });
        expect(screen.getByRole('status')).toHaveTextContent('Loading themes…');
        expect(screen.queryByRole('radio')).toBeNull();
        expect(screen.queryByTestId('wall-themes')).toBeNull();
    });

    it('shows an error above the themes, where a host sent back to pick again sees it', () => {
        setup({ error: 'Something went wrong' });
        const alert = screen.getByRole('alert');
        expect(alert).toHaveTextContent('Something went wrong');
        expect(alert.compareDocumentPosition(screen.getAllByRole('radio')[0])).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
});
