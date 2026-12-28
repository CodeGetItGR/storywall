'use client';

import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useCopyText } from '@/hooks/useCopyText';
import { designReportText } from '@/lib/adminDesigns';
import type { DesignProblem } from '@/lib/designs/compile/problems';

const problemKey = ({ code, section, detail }: DesignProblem) => [code, section, detail].join('\n');

// What has to change in the file before it can be saved, or that nothing does. Codes, for whoever mends the design.
export function DesignReport({ problems, fonts }: { problems: readonly DesignProblem[]; fonts: readonly string[] }) {
    const t = useTranslations('AdminPage.invitationThemes.designs');
    const tAdmin = useTranslations('AdminPage');
    const fontLines = fonts.map((name) => t('unknownFont', { name }));
    const { copied, copy } = useCopyText(designReportText(problems, fontLines));

    if (!problems.length && !fontLines.length) {
        return (
            <p role="status" className="flex items-center gap-2 text-sm font-semibold text-status-good">
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('noProblems')}
            </p>
        );
    }
    const Icon = copied ? Check : Copy;
    return (
        <section role="status" className="space-y-2">
            {/* Heading and copy */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink">{t('problems')}</h3>
                <button
                    type="button"
                    onClick={copy}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-ink hover:bg-canvas"
                >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {copied ? tAdmin('identifiers.copied') : t('copyReport')}
                </button>
            </div>

            {/* Problems */}
            <ul className="divide-y divide-border/70 rounded-md border border-border">
                {problems.map((problem) => (
                    <li key={problemKey(problem)} className="px-3 py-2 font-mono text-[12px] text-ink-muted">
                        <span className="font-semibold text-status-danger">{problem.code}</span>
                        {problem.section && <span className="ml-2">{problem.section}</span>}
                        {problem.detail && <span className="mt-0.5 block wrap-anywhere text-ink">{problem.detail}</span>}
                    </li>
                ))}
                {fontLines.map((line) => (
                    <li key={line} className="px-3 py-2 text-sm text-ink">
                        {line}
                    </li>
                ))}
            </ul>
        </section>
    );
}
