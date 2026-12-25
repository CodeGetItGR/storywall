'use client';

import { useTranslations } from 'next-intl';

// At the invitation's end: plays its opening again. Drawn straight on the page, as InvitationFooter.
export function OpeningAgainButton({ onPlay }: { onPlay: () => void }) {
    const t = useTranslations('InvitationOpening');

    return (
        <div className="on-page flex justify-center px-4 pt-6">
            <button type="button" onClick={onPlay} className="min-h-11 rounded-full border border-current px-4.5 text-sm text-ink">
                {t('again')}
            </button>
        </div>
    );
}
