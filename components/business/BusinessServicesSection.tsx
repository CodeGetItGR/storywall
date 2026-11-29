'use client';

import { useTranslations } from 'next-intl';

import { BusinessHeading } from '@/components/business/BusinessHeading';
import { BusinessServiceRow } from '@/components/business/BusinessServiceRow';
import type { BusinessServiceRow as Row } from '@/lib/business';

// Every service StoryWall gives a business, one row each, with the page's one "Become a partner" link by the heading
// when the server offers it.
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

    return (
        <section aria-labelledby="business-services-title" className="flex flex-col gap-1">
            {/* Heading */}
            <div className="flex items-baseline justify-between gap-3">
                <BusinessHeading id="business-services-title">{t('title')}</BusinessHeading>
                {showPartnerPrompt && (
                    <button type="button" onClick={onBecomePartnerAction} className="rounded-full text-[13px] font-bold text-primary-dark focus-ring">
                        {tPartner('become')}
                    </button>
                )}
            </div>

            {/* Rows */}
            <ul className="flex flex-col">
                {rows.map((row) => (
                    <BusinessServiceRow key={row.key} row={row} onOpenAction={onOpenAction} />
                ))}
            </ul>
        </section>
    );
}
