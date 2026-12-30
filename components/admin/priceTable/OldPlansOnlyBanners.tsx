'use client';

import { useTranslations } from 'next-intl';

import { AdminDiscountCodeDrawer } from '@/components/admin/AdminDiscountCodeDrawer';
import { CollaborationCodeDrawer } from '@/components/admin/CollaborationCodeDrawer';
import { PaidServiceDrawer } from '@/components/admin/PaidServiceDrawer';
import { OldPlansOnlyBanner } from '@/components/admin/priceTable/OldPlansOnlyBanner';
import { PriceTableError } from '@/components/admin/priceTable/PriceTableError';
import { useOldPlansOnlyEditor } from '@/hooks/useOldPlansOnlyEditor';
import { usePriceTableText } from '@/hooks/usePriceTableText';
import type { PlanTierResponseDto, PriceTableResponseDto } from '@/lib/api/types';

export function OldPlansOnlyBanners({ table, eventPlans }: { table: PriceTableResponseDto; eventPlans: PlanTierResponseDto[] }) {
    const t = useTranslations('AdminPage.plans.priceTable.notices');
    const text = usePriceTableText(table.currency);
    const editor = useOldPlansOnlyEditor(table);

    return (
        <>
            {/* Codes */}
            <OldPlansOnlyBanner
                message={t('codes', { count: table.discountCodes.length })}
                items={table.discountCodes}
                onOpenAction={editor.openCode}
            />
            {/* Add-ons */}
            <OldPlansOnlyBanner message={t('addons', { count: table.addons.length })} items={table.addons} onOpenAction={editor.openAddon} />

            <PriceTableError error={editor.error} text={text} />

            {/* Their own drawers */}
            {editor.code && <AdminDiscountCodeDrawer key={editor.code.id} open={editor.isOpen} code={editor.code} onCloseAction={editor.close} />}
            {editor.partnerCode && editor.partner && (
                <CollaborationCodeDrawer
                    key={editor.partnerCode.id}
                    open={editor.isOpen}
                    collaborator={editor.partner}
                    code={editor.partnerCode}
                    onCloseAction={editor.close}
                />
            )}
            {editor.addon && (
                <PaidServiceDrawer
                    key={editor.addon.id}
                    open={editor.isOpen}
                    service={editor.addon}
                    services={editor.addons}
                    eventPlans={eventPlans}
                    onCloseAction={editor.close}
                />
            )}
        </>
    );
}
