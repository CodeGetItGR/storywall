import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingList';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const options: ThemeRadioOption[] = [
    {
        id: 'none',
        presetId: null,
        label: 'No theme',
        backgroundColor: null,
        illustrationUrl: null,
        titleColor: null,
        headingFont: null,
        selected: true,
    },
    {
        id: 'invitation:rose',
        presetId: 'invitation:rose',
        label: 'Rose',
        backgroundColor: '#EEDDCC',
        illustrationUrl: null,
        titleColor: null,
        headingFont: null,
        selected: false,
    },
];

// The picker has its own test.
vi.mock('@/components/feed/edit/FeedOpeningPicker', () => ({ FeedOpeningPicker: ({ value }: { value: string }) => <p>opening: {value}</p> }));

function renderSheet({ disabled = false }: { disabled?: boolean } = {}) {
    const props = { onSelect: vi.fn() };
    render(
        <FeedThemeSheet
            open
            isDesktop={false}
            options={options}
            fontFaces=""
            hasInvitationThemes={false}
            disabled={disabled}
            previewTitle="Wedding"
            onSelect={props.onSelect}
            onClose={vi.fn()}
        />,
    );
    return props;
}

describe('FeedThemeSheet', () => {
    it("shows how the invitation opens only where there is a choice (not in an admin's theme)", () => {
        const sheet = (opening?: FeedOpeningChoices) => (
            <FeedThemeSheet
                open
                isDesktop={false}
                options={options}
                fontFaces=""
                hasInvitationThemes={false}
                disabled={false}
                previewTitle="Wedding"
                opening={opening}
                onSelect={vi.fn()}
                onClose={vi.fn()}
            />
        );
        const { rerender } = render(sheet());
        expect(screen.queryByText(/opening:/)).toBeNull();
        rerender(sheet({ value: 'doors' } as FeedOpeningChoices));
        expect(screen.getByText('opening: doors')).toBeInTheDocument();
    });

    it('lists the themes under the Theme title and sends a pick', () => {
        const { onSelect } = renderSheet();
        expect(screen.getByRole('dialog', { name: 'theme' })).toBeTruthy();
        fireEvent.click(screen.getByRole('radio', { name: /Rose/ }));
        expect(onSelect).toHaveBeenCalledWith('invitation:rose');
    });

    // The sheet is dark: on white cards each theme's title keeps its own colour and stays readable.
    it('draws the theme cards on white', () => {
        renderSheet();
        for (const card of screen.getAllByRole('radio')) expect(card).toHaveClass('bg-white');
    });

    // Owner 2026-12-27: the themes are enough, and "No theme" is the white page.
    it('offers no colours, only the theme cards', () => {
        renderSheet();
        expect(screen.queryByRole('group')).toBeNull();
        expect(screen.queryByText('solidColor')).toBeNull();
        // The one button beside the cards closes the sheet.
        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(screen.getAllByRole('radio')).toHaveLength(2);
    });

    it('has no font tab without a Save my date design', () => {
        renderSheet();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.getByRole('radiogroup', { name: 'design' })).toBeTruthy();
    });

    it('holds the cards while Save runs or a theme loads', () => {
        const { onSelect } = renderSheet({ disabled: true });
        const rose = screen.getByRole('radio', { name: /Rose/ });
        expect(rose.getAttribute('aria-disabled')).toBe('true');
        fireEvent.click(rose);
        expect(onSelect).not.toHaveBeenCalled();
    });
});

// KAN-338: a Save my date design's font pairings have their own tab beside the themes, so they never split the cards.
describe('FeedThemeSheet font tab', () => {
    // jsdom elements can't scroll.
    const scrollTo = vi.fn();
    beforeEach(() => {
        scrollTo.mockClear();
        Element.prototype.scrollTo = scrollTo;
    });

    const PLAIN = { id: 'plain', name: 'Plain', titleFont: 'Georgia', bodyFont: 'Arial', buttonFont: null };

    function pairingsOf(over: Partial<FontPairings> = {}): FontPairings {
        const preview = { title: 'Maria & Nikos', body: 'Monday, 12 July 2027' };
        return { presets: [PLAIN], selectedId: null, isLoading: false, preview, fontFaces: '', choose: vi.fn(), ...over };
    }

    type SheetState = { pairings?: FontPairings | null; open?: boolean; isDesktop?: boolean };

    function sheet({ pairings = pairingsOf(), open = true, isDesktop = false }: SheetState = {}) {
        return (
            <FeedThemeSheet
                open={open}
                isDesktop={isDesktop}
                options={[
                    { ...options[0], selected: false },
                    { ...options[1], selected: true },
                ]}
                fontFaces=""
                hasInvitationThemes={false}
                disabled={false}
                previewTitle="Wedding"
                pairings={pairings}
                onSelect={vi.fn()}
                onClose={vi.fn()}
            />
        );
    }

    const themeTab = () => screen.getByRole('tab', { name: 'theme' });
    const fontTab = () => screen.getByRole('tab', { name: 'themeStyle.fonts' });

    it('opens on the themes, with the cards alone in their grid', () => {
        render(sheet());
        expect(screen.getByRole('dialog', { name: 'theme' })).toBeTruthy();
        expect(themeTab()).toHaveAttribute('aria-selected', 'true');
        expect(fontTab()).toHaveAttribute('aria-selected', 'false');
        expect(screen.getByRole('tabpanel', { name: 'theme' })).toContainElement(screen.getByRole('radiogroup', { name: 'design' }));
        expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('aria-label'))).toEqual(['No theme', 'Rose']);
    });

    it('shows the font pairings alone on their tab and sends a pick', () => {
        const pairings = pairingsOf();
        render(sheet({ pairings }));
        fireEvent.click(fontTab());
        expect(fontTab()).toHaveAttribute('aria-selected', 'true');
        expect(screen.queryByRole('radiogroup', { name: 'design' })).toBeNull();
        const fonts = screen.getByRole('radiogroup', { name: 'themeStyle.fonts' });
        expect(screen.getByRole('tabpanel', { name: 'themeStyle.fonts' })).toContainElement(fonts);
        expect(screen.getByText('Maria & Nikos')).toHaveStyle({ fontFamily: 'Georgia' });
        fireEvent.click(screen.getByRole('radio', { name: 'Plain' }));
        expect(pairings.choose).toHaveBeenCalledExactlyOnceWith('plain');
    });

    // The tab already says "Fonts": no second label above the list.
    it('writes no label of its own above the pairings', () => {
        render(sheet());
        fireEvent.click(fontTab());
        expect(screen.queryByText('themeStyle.fontStyle')).toBeNull();
    });

    it.each([
        ['while the pairings load', { presets: [], isLoading: true }],
        ['when the event type has none', { presets: [] }],
    ])('has no tabs %s', (_, over) => {
        render(sheet({ pairings: pairingsOf(over) }));
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.getByRole('radiogroup', { name: 'design' })).toBeTruthy();
    });

    it('goes back to the themes when the design is gone, and stays there when one is picked again', () => {
        const { rerender } = render(sheet());
        fireEvent.click(fontTab());
        rerender(sheet({ pairings: null }));
        expect(screen.getByRole('radiogroup', { name: 'design' })).toBeTruthy();
        rerender(sheet());
        expect(themeTab()).toHaveAttribute('aria-selected', 'true');
    });

    it('starts on the themes every time it opens', () => {
        const { rerender } = render(sheet());
        fireEvent.click(fontTab());
        rerender(sheet({ open: false }));
        rerender(sheet());
        expect(themeTab()).toHaveAttribute('aria-selected', 'true');
    });

    it('moves between the tabs with the arrow keys, one tab stop for both', () => {
        render(sheet());
        themeTab().focus();
        expect(fontTab()).toHaveAttribute('tabindex', '-1');
        fireEvent.keyDown(themeTab(), { key: 'ArrowRight' });
        expect(fontTab()).toHaveFocus();
        expect(fontTab()).toHaveAttribute('aria-selected', 'true');
        expect(themeTab()).toHaveAttribute('tabindex', '-1');
        fireEvent.keyDown(fontTab(), { key: 'ArrowRight' });
        expect(themeTab()).toHaveFocus();
        fireEvent.keyDown(themeTab(), { key: 'End' });
        expect(fontTab()).toHaveFocus();
        fireEvent.keyDown(fontTab(), { key: 'Home' });
        expect(themeTab()).toHaveFocus();
    });

    it.each([
        ['phone sheet', false],
        ['desktop panel', true],
    ])('starts each tab at its top on the %s', (_, isDesktop) => {
        render(sheet({ isDesktop }));
        scrollTo.mockClear();
        fireEvent.click(fontTab());
        expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    });
});

// Where the focus goes as the sheet closes (KAN-351): Themes, unless it has moved on.
describe.each([
    ['on a phone', false],
    ['on a computer', true],
])('FeedThemeSheet closing %s', (_name, isDesktop) => {
    function openSheet() {
        const sheet = (open: boolean) => (
            <>
                <button data-editor-tour="themes">themes</button>
                <button>elsewhere</button>
                <FeedThemeSheet
                    open={open}
                    isDesktop={isDesktop}
                    options={options}
                    fontFaces=""
                    hasInvitationThemes={false}
                    disabled={false}
                    previewTitle="Wedding"
                    pairings={null}
                    onSelect={vi.fn()}
                    onClose={vi.fn()}
                />
            </>
        );
        const { rerender } = render(sheet(true));
        return () => rerender(sheet(false));
    }
    const button = (name: string) => screen.getByRole('button', { name });
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 100)));

    it('goes back to Themes from inside the sheet', async () => {
        const close = openSheet();
        await settle();
        button('done').focus();
        close();
        await waitFor(() => expect(button('themes')).toHaveFocus());
    });

    it('takes no focus from a dialog that holds it as it opens', async () => {
        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'alertdialog');
        const stay = document.createElement('button');
        dialog.append(stay);
        document.body.append(dialog);
        onTestFinished(() => dialog.remove());
        stay.focus();
        openSheet();
        await settle();
        expect(stay).toHaveFocus();
    });

    it('stays where it moved on to', async () => {
        const close = openSheet();
        await settle();
        button('elsewhere').focus();
        close();
        await settle();
        expect(button('elsewhere')).toHaveFocus();
    });
});
