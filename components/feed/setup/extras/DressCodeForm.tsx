'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { DRESS_COLORS, toggleColor } from '@/lib/invitationSetup/sectionEdits';

const NO_COLORS: readonly string[] = [];

// The colours of the dress code: a tap adds or takes one off. One picked in the editor that isn't among these follows.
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

    return (
        <div role="group" aria-label={t('dressCode')} className="grid grid-cols-6 gap-3 p-1">
            {[...DRESS_COLORS, ...others].map((color) => (
                <ColorButton key={color} color={color} checked={picked.includes(color)} onToggle={toggle} />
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
            className="aspect-square w-full max-w-14 justify-self-center rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.13)] focus-ring aria-checked:shadow-[0_0_0_3px_#fff,0_0_0_5.5px_var(--ink)]"
        />
    );
}
