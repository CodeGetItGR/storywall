'use client';

import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BusinessHeading } from '@/components/business/BusinessHeading';
import { BusinessServiceRow } from '@/components/business/BusinessServiceRow';
import type { BusinessServiceRow as Row } from '@/lib/business';
import { groupServiceRows } from '@/lib/business';

// Every service StoryWall gives a business, one row each: what the business can use first, then the partner ones
// under one locked "For partners" heading (with the page's one "Become a partner" link when the server offers it),
// then what isn't out yet.
export function BusinessServicesSection({
    rows,
    showPartnerPrompt,
    onOpenAction,
    onBecomePartnerAction,
}: {
    rows: Row[];
    showPartnerPrompt: boolean;
    onOpenAction: (row: Row) => void;
    onBecomePartnerAction: () => void;
}) {
    const t = useTranslations('BusinessPage.services');
    const tPartner = useTranslations('Vendors.partner');
    const { available, locked, comingSoon } = groupServiceRows(rows);

    return (
        <section aria-labelledby="business-services-title" className="flex flex-col gap-1">
            {/* Heading */}
            <BusinessHeading id="business-services-title">{t('title')}</BusinessHeading>

            {/* Available */}
            {available.length > 0 && (
                <ul className="flex flex-col">
                    {available.map((row) => (
                        <BusinessServiceRow key={row.key} row={row} onOpenAction={onOpenAction} />
                    ))}
                </ul>
            )}

            {/* For partners */}
            {locked.length > 0 && (
                <div className="mt-5 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-3">
                        <h3 id="business-services-partners" className="flex items-center gap-1.5 text-[13px] font-bold text-ink-muted">
                            <Lock className="size-3.5" aria-hidden="true" strokeWidth={2.5} />
                            {tPartner('partnersOnly')}
                        </h3>
                        {showPartnerPrompt && (
                            <button type="button" onClick={onBecomePartnerAction} className="rounded-full text-[13px] font-bold text-primary-dark focus-ring">
                                {tPartner('become')}
                            </button>
                        )}
                    </div>
                    <ul aria-labelledby="business-services-partners" className="flex flex-col">
                        {locked.map((row) => (
                            <BusinessServiceRow key={row.key} row={row} onOpenAction={onOpenAction} />
                        ))}
                    </ul>
                </div>
            )}

            {/* Coming soon */}
            {comingSoon.length > 0 && (
                <ul className="mt-3 flex flex-col">
                    {comingSoon.map((row) => (
                        <BusinessServiceRow key={row.key} row={row} onOpenAction={onOpenAction} />
                    ))}
                </ul>
            )}
        </section>
    );
}
