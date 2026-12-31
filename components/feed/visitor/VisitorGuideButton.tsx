'use client';

import { useTranslations } from 'next-intl';

import { FEED_EDIT_ROW_BUTTON } from '@/components/feed/edit/FeedEditRow';
import { cn } from '@/lib/utils';

// The setup guide again, over the invitation: the reception, the gift account and the extras are set there.
export function VisitorGuideButton({ onOpen }: { onOpen: () => void }) {
    const t = useTranslations('InvitationSetup');
    return (
        <div className="flex justify-center px-3 pt-3 sm:px-4">
            <button type="button" onClick={onOpen} className={cn(FEED_EDIT_ROW_BUTTON, 'px-3.5')}>
                {t('guide')}
            </button>
        </div>
    );
}
