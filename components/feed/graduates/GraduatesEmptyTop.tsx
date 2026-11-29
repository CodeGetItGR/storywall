'use client';

import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

type GraduatesEmptyTopProps = { onAdd: () => void };

// The host's top on a Graduation event with no graduates yet: one tap adds the first.
export function GraduatesEmptyTop({ onAdd }: GraduatesEmptyTopProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return (
        <div className="graduates-top relative w-full px-2">
            {/* Add graduate */}
            <button
                type="button"
                onClick={onAdd}
                className="flex h-[300px] w-full flex-col items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-ink/25 bg-event font-sans text-sm font-medium text-ink transition-colors hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:h-[375px]"
            >
                <Plus className="h-6 w-6" aria-hidden="true" />
                {t('addGraduate')}
            </button>
        </div>
    );
}
