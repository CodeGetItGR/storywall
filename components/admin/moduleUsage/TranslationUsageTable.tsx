'use client';

import { useTranslations } from 'next-intl';
import { Fragment } from 'react';

import type { TranslationUsageGroup } from '@/lib/adminTranslationUsage';

const NUMBER_CELL = 'px-3 py-2 text-right font-mono text-[13px] whitespace-nowrap text-ink-muted';

export function TranslationUsageTable({ groups }: { groups: TranslationUsageGroup[] }) {
    const t = useTranslations('AdminPage.translations');

    return (
        <section className="min-w-0 rounded-xl border border-border bg-card">
            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                    {/* Columns */}
                    <thead>
                        <tr className="border-b border-border text-left text-[11px] font-bold tracking-wide text-ink-faint uppercase">
                            <th className="px-5 py-3 font-bold">{t('columns.languages')}</th>
                            <th className="px-3 py-3 text-right font-bold">{t('columns.taps')}</th>
                            <th className="px-3 py-3 text-right font-bold">{t('columns.savedCopyTaps')}</th>
                            <th className="px-3 py-3 text-right font-bold">{t('columns.newTranslations')}</th>
                            <th className="px-5 py-3 text-right font-bold">{t('columns.charsSent')}</th>
                        </tr>
                    </thead>

                    {/* Posts, then comments, each followed by its language pairs */}
                    <tbody>
                        {groups.map((group) => (
                            <Fragment key={group.kind}>
                                <tr className="border-t border-border bg-canvas/55 first:border-t-0">
                                    <th scope="colgroup" colSpan={5} className="px-5 py-3 text-left font-bold text-ink">
                                        {t(`kinds.${group.kind}`)}
                                    </th>
                                </tr>
                                {group.rows.map((row) => (
                                    <tr key={row.key}>
                                        <th scope="row" className="py-2 pr-3 pl-9 text-left font-normal text-ink-muted">
                                            {row.languages}
                                        </th>
                                        <td className={NUMBER_CELL}>{row.taps}</td>
                                        <td className={NUMBER_CELL}>{row.savedCopyTaps}</td>
                                        <td className={NUMBER_CELL}>{row.newTranslations}</td>
                                        <td className={`${NUMBER_CELL} pr-5`}>{row.charsSent}</td>
                                    </tr>
                                ))}
                            </Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
