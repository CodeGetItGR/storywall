'use client';

import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { FeedModuleCard, FeedModuleTitle } from '@/components/feed/modules/FeedModuleCard';
import { VendorLogo } from '@/components/vendors/VendorLogo';
import type { VendorRowDto } from '@/lib/api/types';

export type FeedVendorsBlockProps = {
    name: string;
    vendors: readonly VendorRowDto[];
    loading: boolean;
    onOpen: (vendor: VendorRowDto) => void;
    // In edit mode, with room for the block's tools. It also keeps the block, with its empty line, while no vendor is listed.
    underTools?: boolean;
};

// The feed's Vendors block (KAN-296, look L1): one compact row per listed vendor, with their logo, name and type. A
// tap opens their full card. Guests see nothing while no vendor is listed.
export function FeedVendorsBlock({ name, vendors, loading, onOpen, underTools = false }: FeedVendorsBlockProps) {
    const t = useTranslations('Vendors');
    if (!underTools && (loading || vendors.length === 0)) return null;

    return (
        <FeedModuleCard underTools={underTools}>
            {/* Icon and title */}
            <div className="flex flex-col items-center gap-1">
                <Image src="/icons/modules/vendors.svg" alt={name} width={40} height={40} className="feed-module-icon h-10 w-10" unoptimized />
                <FeedModuleTitle>{name}</FeedModuleTitle>
            </div>

            {/* Rows, or the empty line */}
            {vendors.length > 0 ? (
                <ul className="flex w-full flex-col divide-y divide-ink/8 text-left">
                    {vendors.map((vendor) => (
                        <FeedVendorRow key={vendor.id} vendor={vendor} onOpen={onOpen} />
                    ))}
                </ul>
            ) : (
                !loading && <p className="text-sm text-ink-muted">{t('list.empty')}</p>
            )}
        </FeedModuleCard>
    );
}

function FeedVendorRow({ vendor, onOpen }: { vendor: VendorRowDto; onOpen: (vendor: VendorRowDto) => void }) {
    const t = useTranslations('Vendors');
    const name = vendor.businessName ?? '';
    const open = useCallback(() => onOpen(vendor), [onOpen, vendor]);

    return (
        <li>
            <button
                type="button"
                onClick={open}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl py-2.5 text-left hover:bg-surface-muted/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
                <VendorLogo logoUrl={vendor.logoUrl} name={name} className="size-10" />
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{name}</span>
                    <span className="block truncate text-sm text-ink-muted">{t(`types.${vendor.vendorType}`)}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
            </button>
        </li>
    );
}
