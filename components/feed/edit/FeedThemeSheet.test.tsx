import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingSetting';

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
    it("shows how the invitation opens only where there is a choice (not in an admin's theme)", () => {
        const sheet = (opening?: FeedOpeningChoices) => (
            <FeedThemeSheet
                open
                isDesktop={false}
                options={options}
                fontFaces=""
                hasInvitationThemes={false}
                disabled={false}
                solidDisabled={false}
                previewTitle="Wedding"
                solidColor={undefined}
                opening={opening}
                onSelect={vi.fn()}
                onSolidColor={vi.fn()}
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

    // KAN-338: a Save my date design's font pairings, in a row right under the picked design's pair.
    it('offers the font pairings right under the picked design and sends a pick', () => {
        const choose = vi.fn();
        const pairings: FontPairings = {
            presets: [{ id: 'plain', name: 'Plain', titleFont: 'Georgia', bodyFont: 'Arial', buttonFont: null }],
            selectedId: null,
            isLoading: false,
            preview: { title: 'Maria & Nikos', body: 'Monday, 12 July 2027' },
            fontFaces: '',
            choose,
        };
        const designs = ['rose', 'olive', 'sea', 'sand', 'pine'].map((name, index) => ({
            ...options[1],
            id: `invitation:${name}`,
            presetId: `invitation:${name}`,
            label: name,
            selected: index === 2,
        }));
        renderSheet(undefined, [{ ...options[0], selected: false }, ...designs], false, pairings);
        const fonts = screen.getByRole('radiogroup', { name: 'themeStyle.fontStyle' });
        const follows = (first: Element, second: Element) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
        // "sea" is the 4th card: the row follows its pair (olive, sea) and comes before sand.
        expect(screen.getByRole('radiogroup', { name: 'design' })).toContainElement(fonts);
        expect(follows(screen.getByRole('radio', { name: /sea/ }), fonts)).toBe(true);
        expect(follows(fonts, screen.getByRole('radio', { name: /sand/ }))).toBe(true);
        expect(screen.getByText('Maria & Nikos')).toHaveStyle({ fontFamily: 'Georgia' });
        fireEvent.click(screen.getByRole('radio', { name: 'Plain' }));
        expect(choose).toHaveBeenCalledExactlyOnceWith('plain');
    });

    it('has no font style without a Save my date design', () => {
        renderSheet();
        expect(screen.queryByRole('radiogroup', { name: 'themeStyle.fontStyle' })).toBeNull();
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
                    solidDisabled={false}
                    previewTitle="Wedding"
                    solidColor={undefined}
                    pairings={null}
                    onSelect={vi.fn()}
                    onSolidColor={vi.fn()}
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
