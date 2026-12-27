import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

function renderSheet(solidColor?: string, themes: ThemeRadioOption[] = options, disabled = false, pairings: FontPairings | null = null) {
    const props = { onSelect: vi.fn(), onSolidColor: vi.fn() };
    render(
        <FeedThemeSheet
            open
            isDesktop={false}
            options={themes}
            fontFaces=""
            hasInvitationThemes={false}
            disabled={disabled}
            solidDisabled={disabled}
            previewTitle="Wedding"
            solidColor={solidColor}
            pairings={pairings}
            onSelect={props.onSelect}
            onSolidColor={props.onSolidColor}
            onClose={vi.fn()}
        />,
    );
    return props;
}

describe('FeedThemeSheet', () => {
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

    it('offers the solid colours above the designs, each group named by its heading', () => {
        const { onSolidColor } = renderSheet('#B5BFA6');
        const circles = screen.getByRole('group', { name: 'solidColor' });
        const cards = screen.getByRole('radiogroup', { name: 'design' });
        expect(circles.compareDocumentPosition(cards) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(screen.getByRole('button', { name: '#B5BFA6' })).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(screen.getByRole('button', { name: '#AC9FC7' }));
        expect(onSolidColor).toHaveBeenCalledExactlyOnceWith('#AC9FC7');
    });

    it('offers white first, picked with "No theme"', () => {
        const { onSolidColor } = renderSheet('#FFFFFF');
        const circles = screen.getByRole('group', { name: 'solidColor' });
        const white = screen.getByRole('button', { name: '#FFFFFF' });
        expect(circles.firstElementChild).toBe(white);
        expect(white).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('radio', { name: /No theme/ })).toBeChecked();
        fireEvent.click(white);
        expect(onSolidColor).toHaveBeenCalledExactlyOnceWith('#FFFFFF');
    });

    it('has no font tab without a Save my date design', () => {
        renderSheet();
        expect(screen.queryByRole('tablist')).toBeNull();
        expect(screen.getByRole('radiogroup', { name: 'design' })).toBeTruthy();
    });

    it('holds the cards and the colours while Save runs or a theme loads', () => {
        const { onSelect } = renderSheet('#F5E6D3', options, true);
        const rose = screen.getByRole('radio', { name: /Rose/ });
        expect(rose.getAttribute('aria-disabled')).toBe('true');
        fireEvent.click(rose);
        expect(onSelect).not.toHaveBeenCalled();
        expect(screen.getByRole('button', { name: '#F5E6D3' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'moreColors' })).toBeDisabled();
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
                solidDisabled={false}
                previewTitle="Wedding"
                solidColor={undefined}
                pairings={pairings}
                onSelect={vi.fn()}
                onSolidColor={vi.fn()}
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
        expect(screen.queryByRole('group', { name: 'solidColor' })).toBeNull();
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
