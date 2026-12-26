import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemePresetRadioGroup, type ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import type { EventThemeFontDto } from '@/lib/api/types';

vi.mock('@/components/common/ProtectedImage', () => ({ ProtectedImage: () => null }));

const SCRIPT: EventThemeFontDto = { key: 'great-vibes', fallback: 'serif', url: '/api/theme-fonts/great-vibes/1.woff2' };
const ROUNDED: EventThemeFontDto = { key: 'baloo', fallback: 'sans-serif', url: '/api/theme-fonts/baloo/3.woff2' };

const NONE: ThemeRadioOption = {
    id: 'none',
    presetId: null,
    label: 'No theme',
    backgroundColor: null,
    illustrationUrl: null,
    titleColor: null,
    headingFont: null,
    selected: true,
};

function preset(id: string, overrides: Partial<ThemeRadioOption> = {}): ThemeRadioOption {
    return {
        id,
        presetId: id,
        label: `Preset ${id}`,
        backgroundColor: '#BFE6E2',
        illustrationUrl: `https://media.example/${id}.webp`,
        titleColor: null,
        headingFont: null,
        selected: false,
        ...overrides,
    };
}

function renderGroup(options: ThemeRadioOption[]) {
    return render(<ThemePresetRadioGroup options={options} labelledBy="heading" disabled={false} onSelectAction={vi.fn()} />);
}

function labelOf(text: string): HTMLElement {
    return screen.getByText(text);
}

afterEach(cleanup);

describe('ThemePresetRadioGroup swatch', () => {
    const swatchOf = (name: string) => screen.getByRole('radio', { name }).firstElementChild as HTMLElement;

    it("puts a Save my date card's picture on the light neutral, not on the theme's colour", () => {
        renderGroup([preset('a', { neutralSwatch: true, titleFontFamily: 'Georgia, serif', titleColor: '#7A2E3B' }), preset('b')]);
        expect(swatchOf('Preset a')).toHaveClass('bg-canvas');
        expect(swatchOf('Preset a').style.backgroundColor).toBe('');
        expect((labelOf('Preset a').parentElement as HTMLElement).style.getPropertyValue('--event-title')).toBe('#7A2E3B');
        expect(swatchOf('Preset b')).not.toHaveClass('bg-canvas');
        expect(swatchOf('Preset b').style.backgroundColor).toBe('rgb(191, 230, 226)');
    });
});

describe('ThemePresetRadioGroup fonts and title colour', () => {
    it('declares a font shared by two cards only once', () => {
        const { container } = renderGroup([NONE, preset('a', { headingFont: SCRIPT }), preset('b', { headingFont: SCRIPT })]);
        const styles = container.querySelectorAll('style');
        expect(styles).toHaveLength(1);
        expect(styles[0].textContent).toContain('theme-great-vibes');
    });

    it('declares each distinct font', () => {
        const { container } = renderGroup([preset('a', { headingFont: SCRIPT }), preset('b', { headingFont: ROUNDED })]);
        const css = Array.from(container.querySelectorAll('style')).map((style) => style.textContent);
        expect(css).toHaveLength(2);
        expect(css.join('')).toContain('theme-great-vibes');
        expect(css.join('')).toContain('theme-baloo');
    });

    it("sets the card label's font and title colour on its scope", () => {
        renderGroup([preset('a', { headingFont: SCRIPT, titleColor: '#7A2E3B' })]);
        const label = labelOf('Preset a');
        const scope = label.closest('[data-theme-font]') as HTMLElement;
        expect(scope).not.toBeNull();
        expect(scope.style.getPropertyValue('--event-title')).toBe('#7A2E3B');
        expect(scope.style.getPropertyValue('--event-heading-font')).toBe('"theme-great-vibes", serif');
        expect(label).toHaveClass('event-heading', 'text-event-title');
    });

    it('puts the label on the card with no background strip, centred', () => {
        renderGroup([preset('a', { titleColor: '#7A2E3B' })]);
        const label = labelOf('Preset a');
        expect(label.closest('.bg-event')).toBeNull();
        expect(label).toHaveClass('text-center');
        expect(label.parentElement).toHaveClass('items-center', 'justify-center');
    });

    it('keeps a card without a title colour or font on the default look', () => {
        const { container } = renderGroup([preset('a')]);
        const label = labelOf('Preset a');
        expect(label).toHaveClass('text-ink');
        expect(label).not.toHaveClass('text-event-title');
        expect(label.closest('.bg-event')).toBeNull();
        expect(label.closest('[data-theme-font]')).toBeNull();
        expect(container.querySelector('style')).toBeNull();
    });

    it('gives "No theme" no scope, font or colour', () => {
        const { container } = renderGroup([NONE]);
        const label = labelOf('No theme');
        expect(label.closest('[data-theme-font]')).toBeNull();
        expect(label.closest('.bg-event')).toBeNull();
        expect(label).toHaveClass('text-ink');
        expect((label.parentElement as HTMLElement).style.getPropertyValue('--event-title')).toBe('');
        expect(container.querySelector('style')).toBeNull();
    });

    it('previews the event title inside the "No theme" square, as the plain page shows it', () => {
        render(
            <ThemePresetRadioGroup
                options={[NONE, preset('a')]}
                labelledBy="heading"
                disabled={false}
                previewTitle="Anna's baptism"
                onSelectAction={vi.fn()}
            />,
        );
        const titles = screen.getAllByText("Anna's baptism");
        // "No theme": the square and the row under it; the themed card: only the row.
        expect(titles).toHaveLength(3);
        const inSquare = titles.filter((title) => title.classList.contains('alegreya-light'));
        expect(inSquare).toHaveLength(1);
        expect(inSquare[0].closest('[role="radio"]')).toBe(screen.getByRole('radio', { name: 'No theme' }));
        expect(inSquare[0].closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('leaves the "No theme" square empty without an event title', () => {
        renderGroup([NONE]);
        expect(screen.getByRole('radio', { name: 'No theme' }).querySelector('.alegreya-light')).toBeNull();
    });

    it('is still a radio named by its label on a themed card', () => {
        renderGroup([preset('a', { headingFont: SCRIPT, titleColor: '#7A2E3B' })]);
        expect(screen.getByRole('radio', { name: 'Preset a' })).toBeInTheDocument();
    });

    it('gives the label room for script fonts and accents', () => {
        renderGroup([preset('a', { titleColor: '#7A2E3B' })]);
        expect(labelOf('Preset a')).toHaveClass('leading-normal', 'py-1');
    });

    it('keeps a pale title colour', () => {
        renderGroup([preset('a', { titleColor: '#BFE6FF' })]);
        expect(labelOf('Preset a')).toHaveClass('text-event-title');
    });

    it("previews the event title in the theme's font, with the theme name below in the normal font", () => {
        render(
            <ThemePresetRadioGroup
                options={[preset('a', { headingFont: SCRIPT, titleColor: '#7A2E3B' })]}
                labelledBy="heading"
                disabled={false}
                previewTitle="Anna's baptism"
                onSelectAction={vi.fn()}
            />,
        );
        const title = screen.getByText("Anna's baptism");
        expect(title).toHaveClass('event-heading', 'text-event-title');
        expect(title.closest('[data-theme-font]')).not.toBeNull();
        const name = screen.getByText('Preset a');
        expect(name).not.toHaveClass('event-heading');
        expect(name.closest('[data-theme-font]')).toBeNull();
        expect(screen.getByRole('radio', { name: 'Preset a' })).toBeInTheDocument();
    });

    it.each([null, 'pink'])('treats a valid title and font on an unusable background (%s) as no theme', (backgroundColor) => {
        renderGroup([preset('a', { backgroundColor, titleColor: '#7A2E3B', headingFont: SCRIPT })]);
        const label = labelOf('Preset a');
        expect(label.closest('.bg-event')).toBeNull();
        expect(label.closest('[data-theme-font]')).toBeNull();
        expect(label).toHaveClass('text-ink');
        expect((label.parentElement as HTMLElement).style.getPropertyValue('--event-title')).toBe('');
    });

    it('ignores a title colour that is not #RRGGBB', () => {
        renderGroup([preset('a', { titleColor: 'red' })]);
        const label = labelOf('Preset a');
        expect(label).toHaveClass('text-ink');
        expect(label.closest('.bg-event')).toBeNull();
        expect((label.parentElement as HTMLElement).style.getPropertyValue('--event-title')).toBe('');
    });

    it("doesn't let a malformed font drop a valid sibling with the same key", () => {
        const malformed: EventThemeFontDto = { ...SCRIPT, url: 'https://evil.example/great-vibes.woff2' };
        const { container } = renderGroup([preset('a', { headingFont: malformed }), preset('b', { headingFont: SCRIPT })]);
        const styles = container.querySelectorAll('style');
        expect(styles).toHaveLength(1);
        expect(styles[0].textContent).toContain('/api/theme-fonts/great-vibes/1.woff2');
    });
});

describe('ThemePresetRadioGroup layout', () => {
    it('lays the Theme page out 2 per row on phones, 3 on tablets and 4 on desktop', () => {
        renderGroup([NONE, preset('a')]);
        expect(screen.getByRole('radiogroup')).toHaveClass('grid-cols-2', 'sm:grid-cols-3', 'lg:grid-cols-4', 'gap-2.5');
    });

    it('gives the Theme page cards 18px corners and a 100px art box (120px on desktop)', () => {
        renderGroup([preset('a')]);
        const card = screen.getByRole('radio', { name: 'Preset a' });
        expect(card).toHaveClass('rounded-[18px]');
        expect(card.firstElementChild).toHaveClass('h-25', 'lg:h-30', 'rounded-md');
    });

    it('keeps the event-creation step on two square cards per row', () => {
        render(<ThemePresetRadioGroup options={[preset('a')]} labelledBy="heading" disabled={false} size="large" onSelectAction={vi.fn()} />);
        const group = screen.getByRole('radiogroup');
        expect(group).toHaveClass('grid-cols-2');
        expect(group).not.toHaveClass('lg:grid-cols-4');
        expect(screen.getByRole('radio', { name: 'Preset a' }).firstElementChild).toHaveClass('aspect-square');
    });

    it('draws white cards only on a dark surface', () => {
        const { rerender } = render(<ThemePresetRadioGroup options={[preset('a')]} labelledBy="heading" disabled={false} onSelectAction={vi.fn()} />);
        expect(screen.getByRole('radio', { name: 'Preset a' })).not.toHaveClass('bg-white');
        rerender(<ThemePresetRadioGroup options={[preset('a')]} labelledBy="heading" disabled={false} onDark onSelectAction={vi.fn()} />);
        expect(screen.getByRole('radio', { name: 'Preset a' })).toHaveClass('bg-white');
    });
});

describe('Save my date cards', () => {
    const invitation = (overrides: Partial<ThemeRadioOption> = {}): ThemeRadioOption => ({
        id: 'invitation:rose',
        presetId: 'invitation:rose',
        label: 'Rose',
        backgroundColor: null,
        illustrationUrl: null,
        titleColor: '#9C4A5A',
        headingFont: null,
        titleFontFamily: '"Playfair Display", serif',
        selected: false,
        ...overrides,
    });

    it("draws the title in the theme's font", () => {
        render(<ThemePresetRadioGroup options={[invitation()]} labelledBy="h" disabled={false} onSelectAction={vi.fn()} />);
        const title = screen.getByText('Rose').parentElement!;
        expect(title).toHaveAttribute('data-theme-font', '');
        expect(title.style.getPropertyValue('--event-heading-font')).toBe('"Playfair Display", serif');
    });

    it('says why a locked card needs Save my date', () => {
        render(
            <ThemePresetRadioGroup
                options={[invitation({ locked: true, lockedLabel: 'Needs Save my date' })]}
                labelledBy="h"
                disabled={false}
                onSelectAction={vi.fn()}
            />,
        );
        expect(screen.getByRole('radio', { name: 'Rose' })).toHaveAccessibleDescription('Needs Save my date');
        expect(screen.getByTitle('Needs Save my date')).toBeInTheDocument();
    });

    it("a locked card the host can't buy is not pickable", () => {
        const onSelect = vi.fn();
        render(
            <ThemePresetRadioGroup
                options={[invitation({ presetId: undefined, locked: true, lockedLabel: 'Needs Save my date' })]}
                labelledBy="h"
                disabled={false}
                onSelectAction={onSelect}
            />,
        );
        fireEvent.click(screen.getByRole('radio', { name: 'Rose' }));
        expect(onSelect).not.toHaveBeenCalled();
    });
});

// The feed's Theme sheet puts its font style in a row right under the picked card (KAN-338).
describe('ThemePresetRadioGroup row after the picked card', () => {
    const cards = (at: number) => ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id, index) => preset(id, { selected: index === at }));
    const slot = <div role="radio" aria-checked={false} tabIndex={0} aria-label="Inner" />;

    function renderWithRow(options: ThemeRadioOption[], size: 'default' | 'large' = 'large') {
        return render(
            <ThemePresetRadioGroup options={options} labelledBy="heading" disabled={false} size={size} afterPickedRow={slot} onSelectAction={vi.fn()} />,
        );
    }

    // The cards and the row, in the order the grid draws them.
    function order(): string[] {
        return Array.from(screen.getByRole('radiogroup').children)
            .filter((child) => child.matches('[role="radio"], [data-picked-row]'))
            .map((child) => (child.hasAttribute('data-picked-row') ? 'row' : child.getAttribute('aria-label') ?? child.textContent ?? ''));
    }

    it('sits after the picked card\'s pair, spanning the grid, with the other cards below', () => {
        renderWithRow(cards(4));
        expect(order()).toEqual(['Preset a', 'Preset b', 'Preset c', 'Preset d', 'Preset e', 'Preset f', 'row', 'Preset g']);
        expect(document.querySelector('[data-picked-row]')).toHaveClass('col-span-full');
    });

    it('moves with the picked card', () => {
        const { rerender } = renderWithRow(cards(1));
        expect(order().indexOf('row')).toBe(2);
        rerender(
            <ThemePresetRadioGroup options={cards(6)} labelledBy="heading" disabled={false} size="large" afterPickedRow={slot} onSelectAction={vi.fn()} />,
        );
        expect(order().at(-1)).toBe('row');
    });

    it('draws no row when nothing is picked or there is nothing to put in it', () => {
        renderWithRow(cards(-1));
        expect(document.querySelector('[data-picked-row]')).toBeNull();
        cleanup();
        render(<ThemePresetRadioGroup options={cards(2)} labelledBy="heading" disabled={false} size="large" onSelectAction={vi.fn()} />);
        expect(document.querySelector('[data-picked-row]')).toBeNull();
    });

    it('goes after the last card when the columns change with the width', () => {
        renderWithRow(cards(1), 'default');
        expect(order().at(-1)).toBe('row');
    });

    it('lets the arrow keys pass over the row', () => {
        renderWithRow(cards(1));
        const b = screen.getByRole('radio', { name: 'Preset b' });
        b.focus();
        fireEvent.keyDown(b, { key: 'ArrowRight' });
        expect(screen.getByRole('radio', { name: 'Preset c' })).toHaveFocus();
        fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
        expect(b).toHaveFocus();
        fireEvent.keyDown(b, { key: 'End' });
        expect(screen.getByRole('radio', { name: 'Preset g' })).toHaveFocus();
        const inner = screen.getByRole('radio', { name: 'Inner' });
        inner.focus();
        fireEvent.keyDown(inner, { key: 'ArrowRight' });
        expect(inner).toHaveFocus();
    });
});

describe('ThemePresetRadioGroup under each card', () => {
    function renderBelow(options: ThemeRadioOption[]) {
        function below(option: ThemeRadioOption) {
            return <button type="button">{`Under ${option.label}`}</button>;
        }
        return render(<ThemePresetRadioGroup options={options} labelledBy="heading" disabled={false} below={below} onSelectAction={vi.fn()} />);
    }

    it('draws the slot under each card, outside the radio', () => {
        renderBelow([preset('a'), preset('b', { selected: true })]);
        for (const name of ['Preset a', 'Preset b']) {
            const radio = screen.getByRole('radio', { name });
            const under = screen.getByRole('button', { name: `Under ${name}` });
            expect(radio.contains(under)).toBe(false);
            expect(under.parentElement).toBe(radio.parentElement);
            expect(radio.parentElement?.getAttribute('role')).not.toBe('radiogroup');
        }
    });

    it('leaves the cards as direct children of the group without it', () => {
        renderGroup([preset('a'), preset('b')]);
        const group = screen.getByRole('radiogroup');
        for (const radio of screen.getAllByRole('radio')) expect(radio.parentElement).toBe(group);
    });

    it('moves between the cards with the arrow keys, passing over the slot', () => {
        renderBelow([preset('a', { selected: true }), preset('b'), preset('c')]);
        const [a, b, c] = screen.getAllByRole('radio');
        a.focus();
        fireEvent.keyDown(a, { key: 'ArrowRight' });
        expect(b).toHaveFocus();
        fireEvent.keyDown(b, { key: 'ArrowDown' });
        expect(c).toHaveFocus();
        fireEvent.keyDown(c, { key: 'ArrowRight' });
        expect(a).toHaveFocus();
    });

    it('leaves the arrow keys alone on the slot', () => {
        renderBelow([preset('a', { selected: true }), preset('b')]);
        const under = screen.getByRole('button', { name: 'Under Preset a' });
        under.focus();
        fireEvent.keyDown(under, { key: 'ArrowRight' });
        expect(under).toHaveFocus();
    });
});
