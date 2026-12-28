'use client';

import { useLocale, useTranslations } from 'next-intl';

import { DesignVersionState } from '@/components/admin/saveMyDate/designs/DesignVersionState';
import { type AdminDesignVersionDto, designVersionState, formatFileSize } from '@/lib/adminDesigns';
import { formatDate } from '@/lib/datetime';
import { cn } from '@/lib/utils';

// With the time: a design gets several versions in a day.
const DATE_FORMAT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };

type DesignVersionRowProps = {
    version: AdminDesignVersionDto;
    // The one in the preview
    isShown: boolean;
    onShowAction: (number: number) => void;
    onPublishAction: (number: number) => void;
};

export function DesignVersionRow({ version, isShown, onShowAction, onPublishAction }: DesignVersionRowProps) {
    const t = useTranslations('AdminPage.invitationThemes.designs');
    const locale = useLocale();
    const { number } = version;
    const state = designVersionState(version);

    function handleShow() {
        onShowAction(number);
    }

    function handlePublish() {
        onPublishAction(number);
    }

    return (
        <tr className={cn('border-b border-border/70 last:border-b-0', isShown ? 'bg-canvas' : 'hover:bg-canvas/60')}>
            {/* Version */}
            <td className="px-3 py-2">
                <button
                    type="button"
                    onClick={handleShow}
                    aria-pressed={isShown}
                    aria-label={`${t('columns.version')} ${number}`}
                    className="min-h-9 min-w-9 rounded-md px-2 text-left font-mono text-sm font-semibold text-ink hover:underline"
                >
                    {number}
                </button>
            </td>
            {/* Date */}
            <td className="px-3 py-2 font-mono text-[12px] whitespace-nowrap text-ink-muted">{formatDate(locale, version.createdAt, DATE_FORMAT)}</td>
            {/* Size */}
            <td className="px-3 py-2 font-mono text-[12px] whitespace-nowrap text-ink-muted">{formatFileSize(locale, version.fileBytes)}</td>
            {/* Status */}
            <td className="px-3 py-2">
                <DesignVersionState state={state} />
            </td>
            {/* Publish, or go back to it */}
            <td className="px-3 py-2 text-right">
                {state !== 'LIVE' && (
                    <button
                        type="button"
                        onClick={handlePublish}
                        className="inline-flex min-h-9 items-center rounded-md border border-border bg-card px-3 text-sm font-semibold whitespace-nowrap text-ink hover:bg-canvas"
                    >
                        {state === 'EARLIER' ? t('goBack', { number }) : t('publish')}
                    </button>
                )}
            </td>
        </tr>
    );
}
