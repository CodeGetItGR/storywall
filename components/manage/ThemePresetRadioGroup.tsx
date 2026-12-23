'use client';

import { Fragment, type KeyboardEvent, type ReactNode, useState } from 'react';

import { ThemeFontFace } from '@/components/event/ThemeFontFace';
import { ThemePresetOption } from '@/components/manage/ThemePresetOption';
import type { EventThemeFontDto } from '@/lib/api/types';
import { pickedRowEnd, themeFontFaceCss } from '@/lib/eventTheme';
import { cn } from '@/lib/utils';

const NEXT_KEYS = ['ArrowRight', 'ArrowDown'];
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp'];
// `large` draws two cards a row at every width.
const LARGE_COLUMNS = 2;

export type ThemeRadioOption = {
    id: string;
    // Null for "No theme"; undefined for an applied theme that can't be picked again.
    presetId: string | null | undefined;
    label: string;
    backgroundColor: string | null;
    illustrationUrl: string | null;
    titleColor: string | null;
    headingFont: EventThemeFontDto | null;
    // A Save my date theme's title font, as its design names it; the card's title uses it.
    titleFontFamily?: string | null;
    // A Save my date theme: its picture sits on one light neutral, not on the theme's own colour.
    neutralSwatch?: boolean;
    // Needs the save_my_date module; lockedLabel says so.
    locked?: boolean;
    lockedLabel?: string;
    selected: boolean;
};

// The theme cards as one radio group, with a roving tab stop and arrow/Home/End keys.
// Shared by the host's Theme section and the event-creation theme step.
export function ThemePresetRadioGroup({
    options,
    labelledBy,
    disabled,
    savingPresetId,
    size = 'default',
    onDark = false,
    previewTitle,
    afterPickedRow,
    below,
    onSelectAction,
}: {
    options: ThemeRadioOption[];
    labelledBy: string;
    disabled: boolean;
    // The preset id being saved (null for "No theme"), or undefined when nothing is saving.
    savingPresetId?: string | null;
    // `large`: two cards per row with tight gaps and bigger art, for the narrow event-creation column.
    size?: 'default' | 'large';
    // White cards, for a dark surface (the feed's Theme sheet): the titles keep their own colours.
    onDark?: boolean;
    // The event's title, previewed in each theme's font with the theme name below it.
    previewTitle?: string;
    // A full-width row right under the picked card's row (`large` only; after the last card otherwise). The arrow keys
    // pass over it. The feed's Theme sheet puts its font style here (KAN-338).
    afterPickedRow?: ReactNode;
    // Drawn under each card, outside the radio (the arrow keys pass over it): the wizard's Preview button.
    below?: (option: ThemeRadioOption) => ReactNode;
    onSelectAction: (presetId: string | null) => void;
}) {
    // The option last focused; the tab stop follows it.
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const tabbableId =
        (options.some((option) => option.id === focusedId) ? focusedId : options.find((option) => option.selected)?.id) ?? options[0]?.id;

    // One @font-face per font, however many cards share it: the first valid one per key, skipping
    // fonts that would declare nothing.
    const fontsByKey = new Map<string, EventThemeFontDto>();
    for (const option of options) {
        const font = option.headingFont;
        if (font && themeFontFaceCss(font) !== null && !fontsByKey.has(font.key)) fontsByKey.set(font.key, font);
    }
    const fonts = [...fontsByKey.values()];
    const rowEnd = afterPickedRow
        ? pickedRowEnd(
              options.map((option) => option.selected),
              size === 'large' ? LARGE_COLUMNS : null,
          )
        : -1;

    function handleKeyDown(keyEvent: KeyboardEvent<HTMLDivElement>) {
        const { key } = keyEvent;
        const radios = Array.from(keyEvent.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')).filter(
            (radio) => !radio.closest('[data-picked-row]'),
        );
        const current = radios.indexOf(document.activeElement as HTMLElement);
        if (current === -1) return;
        let next: number;
        if (NEXT_KEYS.includes(key)) next = (current + 1) % radios.length;
        else if (PREVIOUS_KEYS.includes(key)) next = (current - 1 + radios.length) % radios.length;
        else if (key === 'Home') next = 0;
        else if (key === 'End') next = radios.length - 1;
        else return;
        keyEvent.preventDefault();
        radios[next].focus();
    }

    return (
        <div
            role="radiogroup"
            aria-labelledby={labelledBy}
            onKeyDown={handleKeyDown}
            className={cn('mt-4 grid grid-cols-2', size === 'default' ? 'gap-2.5 sm:grid-cols-3 lg:grid-cols-4' : '-mx-2 gap-4')}
        >
            {fonts.map((font) => (
                <ThemeFontFace key={font.key} font={font} />
            ))}
            {options.map((option, index) => {
                const optionProps = {
                    optionId: option.id,
                    presetId: option.presetId,
                    label: option.label,
                    backgroundColor: option.backgroundColor,
                    illustrationUrl: option.illustrationUrl,
                    titleColor: option.titleColor,
                    headingFont: option.headingFont,
                    titleFontFamily: option.titleFontFamily ?? null,
                    neutralSwatch: option.neutralSwatch ?? false,
                    locked: option.locked ?? false,
                    lockedLabel: option.lockedLabel,
                    selected: option.selected,
                    saving: option.presetId !== undefined && savingPresetId !== undefined && savingPresetId === option.presetId,
                    disabled,
                    tabbable: option.id === tabbableId,
                    size,
                    onDark,
                    previewTitle,
                    onSelectAction,
                    onFocusAction: setFocusedId,
                };
                return (
                    <Fragment key={option.id}>
                        {below ? (
                            <div className="flex flex-col gap-2">
                                <ThemePresetOption {...optionProps} />
                                {/* Under the card */}
                                {below(option)}
                            </div>
                        ) : (
                            <ThemePresetOption {...optionProps} />
                        )}
                        {/* After the picked row */}
                        {index === rowEnd && (
                            <div data-picked-row="" className={cn('col-span-full empty:hidden', size === 'large' && 'px-2')}>
                                {afterPickedRow}
                            </div>
                        )}
                    </Fragment>
                );
            })}
        </div>
    );
}
