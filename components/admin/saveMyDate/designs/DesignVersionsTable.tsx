'use client';

import { useTranslations } from 'next-intl';

import { DesignVersionRow } from '@/components/admin/saveMyDate/designs/DesignVersionRow';
import type { AdminDesignVersionDto } from '@/lib/adminDesigns';

type DesignVersionsTableProps = {
    // Newest first
    versions: readonly AdminDesignVersionDto[];
    shownNumber: number | null;
    onShowAction: (number: number) => void;
    onPublishAction: (number: number) => void;
};

// Its own scroll, so the preview under it stays near however many versions there are.
export function DesignVersionsTable({ versions, shownNumber, onShowAction, onPublishAction }: DesignVersionsTableProps) {
    const t = useTranslations('AdminPage.invitationThemes.designs');
    if (!versions.length) return <p className="px-3 py-8 text-center text-sm text-ink-muted">{t('noVersions')}</p>;
    return (
        <div className="max-h-72 overflow-auto">
            <table className="w-full min-w-140 text-left">
                <thead className="sticky top-0 bg-card">
                    <tr className="border-b border-border text-[11px] font-bold tracking-wide text-ink-faint uppercase">
                        <th className="px-3 py-2">{t('columns.version')}</th>
                        <th className="px-3 py-2">{t('columns.date')}</th>
                        <th className="px-3 py-2">{t('columns.size')}</th>
                        <th className="px-3 py-2">{t('columns.status')}</th>
                        <th className="px-3 py-2" />
                    </tr>
                </thead>
                <tbody>
                    {versions.map((version) => (
                        <DesignVersionRow
                            key={version.number}
                            version={version}
                            isShown={version.number === shownNumber}
                            onShowAction={onShowAction}
                            onPublishAction={onPublishAction}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
}
