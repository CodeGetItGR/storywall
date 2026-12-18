'use client';

import { Pencil, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { VendorLogo } from '@/components/vendors/VendorLogo';
import type { PartnerRole } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import type { ProfileLoadState } from '@/lib/vendors';

// Who the business is: logo, name, type and Partner, once. Once their details have loaded the whole row opens them for
// editing; a retry shows if they failed.
export function BusinessHero({
    name,
    logoUrl,
    vendorType,
    partner,
    profileState,
    canEdit,
    onEditAction,
    onRetryProfileAction,
}: {
    name: string | null;
    logoUrl: string | null;
    vendorType: PartnerRole | null;
    partner: boolean;
    profileState: ProfileLoadState;
    canEdit: boolean;
    onEditAction: () => void;
    onRetryProfileAction: () => void;
}) {
    const t = useTranslations('BusinessPage');
    const tVendors = useTranslations('Vendors');
    const displayName = name ?? t('unnamed');
    const identity = (
        <>
            {/* Logo */}
            <VendorLogo logoUrl={logoUrl} name={displayName} className="size-16 sm:size-18" />

            {/* Name and type */}
            <span className="min-w-0 flex-1">
                <span id="business-name" className="line-clamp-2 block text-[22px] leading-tight font-extrabold tracking-tight break-words text-ink sm:text-[28px]">
                    {displayName}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-muted sm:text-[15px]">
                    {vendorType && <span>{tVendors(`types.${vendorType}`)}</span>}
                    {vendorType && partner && <span aria-hidden="true">·</span>}
                    {partner && <span className="font-semibold text-status-good">{t('partnerPill')}</span>}
                </span>
            </span>
        </>
    );

    return (
        <section aria-labelledby="business-name" className="flex items-center gap-3">
            {/* Identity */}
            {canEdit && profileState !== 'failed' ? (
                <button
                    type="button"
                    onClick={onEditAction}
                    disabled={profileState === 'loading'}
                    aria-describedby="business-edit"
                    className="-m-2 flex min-w-0 flex-1 items-center gap-3.5 rounded-3xl p-2 text-left focus-ring disabled:cursor-default"
                >
                    {identity}
                    <Pencil className="size-4.5 shrink-0 text-ink-faint" aria-hidden="true" />
                    <span id="business-edit" className="sr-only">
                        {t('edit')}
                    </span>
                </button>
            ) : (
                <div className={cn('flex min-w-0 flex-1 items-center gap-3.5')}>{identity}</div>
            )}

            {/* Retry when the details failed to load. Without a profile the setup card offers them instead. */}
            {profileState === 'failed' && (
                <Button type="button" variant="outline" onClick={onRetryProfileAction} className="shrink-0 gap-2 rounded-full px-3">
                    <RefreshCw className="size-4" aria-hidden="true" />
                    {t('retryProfile')}
                </Button>
            )}
        </section>
    );
}
