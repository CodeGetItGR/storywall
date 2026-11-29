'use client';

import { useTranslations } from 'next-intl';

import { GraduateCardArt } from '@/components/feed/graduates/GraduateCardArt';

type GraduatesEmptyTopProps = { onAdd: () => void };

// The host's top on a Graduation event with no graduates yet: a graduation drawing on a wash of the theme's colour,
// and one tap anywhere on it adds the first graduate.
export function GraduatesEmptyTop({ onAdd }: GraduatesEmptyTopProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return (
        <div className="graduates-top relative w-full px-2">
            <button
                type="button"
                onClick={onAdd}
                className="group flex h-[300px] w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-[1.5rem] bg-[linear-gradient(color-mix(in_oklab,var(--color-primary)_22%,white),color-mix(in_oklab,var(--color-primary)_42%,white))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-[375px]"
            >
                {/* Drawing */}
                <GraduateCardArt className="block w-[min(300px,88%)] transition-transform group-hover:-translate-y-0.5 sm:w-[340px]" />

                {/* Add graduate */}
                <span className="rounded-full bg-ink px-5 py-2.5 font-sans text-sm font-medium text-white shadow-[0_6px_18px_rgba(0,0,0,0.18)]">
                    {t('addGraduate')}
                </span>
            </button>
        </div>
    );
}
