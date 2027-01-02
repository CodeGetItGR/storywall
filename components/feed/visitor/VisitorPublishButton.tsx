'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { FEED_EDIT_ROW_BUTTON } from '@/components/feed/edit/FeedEditRow';
import { useSavedFirst } from '@/hooks/useSavedFirst';
import { cn } from '@/lib/utils';

type VisitorPublishButtonProps = {
    // Waits for the photos and the last save; false: not everything is saved, and the row says so.
    flush: () => Promise<boolean>;
    onPublish: () => void;
};

// Publish in edit mode's row, in the preview too. It goes on only with everything saved.
export function VisitorPublishButton({ flush, onPublish }: VisitorPublishButtonProps) {
    const t = useTranslations('InvitationEditor');
    const { run, waiting } = useSavedFirst(flush, onPublish);

    return (
        <button
            type="button"
            onClick={run}
            disabled={waiting}
            aria-busy={waiting}
            className={cn(FEED_EDIT_ROW_BUTTON, 'border-transparent px-3.5 font-semibold text-white bg-gradient-brand')}
        >
            {waiting && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />}
            {t('publish')}
        </button>
    );
}
