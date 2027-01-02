'use client';

import { useCallback } from 'react';

import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { addDressCodeColor, MAX_DRESS_CODE_COLORS, removeDressCodeColor, setDressCodeColor } from '@/lib/invitation/sectionSettingsEdits';

// The mixer for a new colour opens on the last one, or the theme's main colour.
export function useDressCodeSettings({ section, edit, theme }: SettingsScope<SectionOf<'dressCode'>>) {
    const { colors } = section.data;
    const start = colorInputValue(colors.at(-1) ?? theme.colors.primary);

    const add = useCallback((color: string) => edit(addDressCodeColor(section.id, color)), [edit, section.id]);
    const change = useCallback(
        (index: number, color: string) => edit(setDressCodeColor(section.id, index, color), `color:${index}`),
        [edit, section.id],
    );
    const remove = useCallback((index: number) => edit(removeDressCodeColor(section.id, index)), [edit, section.id]);

    return { colors, start, canAdd: colors.length < MAX_DRESS_CODE_COLORS, add, change, remove };
}
