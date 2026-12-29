'use client';

import { useTranslations } from 'next-intl';

// At the invitation's end: plays its opening again. In the text colour of what it sits on, as InvitationFooter.
export function OpeningAgainButton({ onPlay }: { onPlay: () => void }) {
    const t = useTranslations('InvitationOpening');

    return (
        <div className="flex justify-center px-4 pb-3">
            <button type="button" onClick={onPlay} className="min-h-11 rounded-full border border-current px-4.5 text-sm">
                {t('again')}
            </button>
        </div>
    );
}
