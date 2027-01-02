'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { ColorMixer } from '@/components/ui/color/ColorMixer';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { MAX_DRESS_CODE_COLORS, withDressCodeColor } from '@/lib/invitation/sectionSettingsEdits';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { DRESS_COLORS, toggleColor } from '@/lib/invitationSetup/sectionEdits';
import { cn } from '@/lib/utils';

const NO_COLORS: readonly string[] = [];
// Where the mixer opens with no colour picked: a clear hue, so moving along the bar shows at once.
const MIXER_START = '#a34a4a';
const CIRCLE_SIZE = 'aspect-square h-auto w-full max-w-14 justify-self-center';

// The colours of the dress code: a tap adds or takes one off. "+" ends the ready ones and mixes any other; the host's own follow it.
export function DressCodeForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionNames');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'dressCode');
    const picked = (section?.data.colors ?? NO_COLORS).map((color) => color.toLowerCase());
    const others = picked.filter((color) => !DRESS_COLORS.includes(color as (typeof DRESS_COLORS)[number]));
    const toggle = useCallback(
        (color: string) =>
            edit(({ data }) => {
                data.colors = toggleColor(data.colors, color);
            }),
        [edit],
    );
    const add = useCallback(
        (color: string) =>
            edit(({ data }) => {
                data.colors = withDressCodeColor(data.colors, color);
            }),
        [edit],
    );

    return (
        <div role="group" aria-label={t('dressCode')} className="grid grid-cols-6 gap-3 p-1">
            {/* Ready colours */}
            {DRESS_COLORS.map((color) => (
                <ColorButton key={color} color={color} checked={picked.includes(color)} onToggle={toggle} />
            ))}

            {/* Any other colour */}
            <ColorMixer
                value={undefined}
                start={colorInputValue(picked.at(-1), MIXER_START)}
                surface="light"
                disabled={picked.length >= MAX_DRESS_CODE_COLORS}
                live={false}
                onChange={add}
                className={CIRCLE_SIZE}
            />

            {/* The host's own colours */}
            {[...new Set(others)].map((color) => (
                <ColorButton key={color} color={color} checked onToggle={toggle} />
            ))}
        </div>
    );
}

function ColorButton({ color, checked, onToggle }: { color: string; checked: boolean; onToggle: (color: string) => void }) {
    const toggle = useCallback(() => onToggle(color), [color, onToggle]);
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={color}
            onClick={toggle}
            style={{ backgroundColor: color }}
            className={cn(
                CIRCLE_SIZE,
                'rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.13)] focus-ring aria-checked:shadow-[0_0_0_3px_#fff,0_0_0_5.5px_var(--ink)]',
            )}
        />
    );
}
