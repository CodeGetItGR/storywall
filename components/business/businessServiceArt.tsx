import { Layers, MessageCircle, QrCode } from 'lucide-react';

import { PARTNER_ART } from '@/components/vendorPages/art/partnerArt';
import type { VendorArt } from '@/components/vendorPages/art/VendorPageArt';
import { PAPER } from '@/components/vendors/me/VendorToolArt';
import type { BusinessComingSoon, BusinessService } from '@/lib/business';
import { cn } from '@/lib/utils';

// A guest's question, with the date card they ask about.
function InquiriesArt() {
    return (
        <>
            <div className={cn(PAPER, 'absolute top-3 left-2 flex w-10.5 -rotate-4 flex-col gap-1 rounded-lg rounded-bl-[2px] p-1.5')}>
                <span className="h-1 w-6.5 rounded-full bg-primary/60" />
                <span className="h-1 w-4 rounded-full bg-ink/15" />
            </div>
            <div className={cn(PAPER, 'absolute right-2 bottom-2.5 w-7.5 rotate-5 p-0.75')}>
                <span className="block h-1.25 rounded-t-[2px] bg-primary" />
                <span className="flex h-3.5 items-center justify-center text-[9px] leading-none font-bold text-ink">24</span>
            </div>
            <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary text-white shadow-sm">
                <MessageCircle className="size-3" />
            </span>
        </>
    );
}

// A QR card with the vendor's logo next to ours.
function PrintKitArt() {
    return (
        <>
            <div className={cn(PAPER, 'absolute top-3 left-3.5 h-11 w-9 -rotate-8 opacity-70')} />
            <div className={cn(PAPER, 'relative flex w-10 rotate-3 flex-col items-center gap-1 px-1 pt-1.5 pb-1')}>
                <QrCode className="size-5.5 text-status-violet" strokeWidth={2.25} />
                <span className="flex gap-0.75">
                    <span className="size-2 rounded-full [background-image:var(--brand-gradient)]" />
                    <span className="size-2 rounded-[2px] bg-status-violet/45" />
                </span>
            </div>
        </>
    );
}

// A stack of events bought together.
function EventPacksArt() {
    return (
        <>
            {[
                ['top-3 left-3 -rotate-8', 'bg-status-info/35'],
                ['top-4.5 left-4 -rotate-2', 'bg-status-info/50'],
                ['top-6 left-5 rotate-4', 'bg-status-info'],
            ].map(([place, dot]) => (
                <div key={place} className={cn(PAPER, 'absolute flex h-7 w-10 flex-col gap-1 p-1.25', place)}>
                    <span className={cn('size-2.5 rounded-full', dot)} />
                    <span className="h-1 w-5.5 rounded-full bg-ink/15" />
                </div>
            ))}
            <span className="absolute right-2 bottom-2 flex size-5 items-center justify-center rounded-full bg-status-info text-white shadow-sm">
                <Layers className="size-3" />
            </span>
        </>
    );
}

// A drawing per service on the business page: the partner perks reuse the vendor pages' drawings.
export const SERVICE_ART: Record<BusinessService | BusinessComingSoon, VendorArt> = {
    inquiries: { Art: InquiriesArt, wash: 'bg-primary-light' },
    printPrices: PARTNER_ART.printPrices,
    reach: PARTNER_ART.fullReach,
    feedCard: PARTNER_ART.feedCard,
    discount: PARTNER_ART.discount,
    printKit: { Art: PrintKitArt, wash: 'bg-status-violet-wash' },
    eventPacks: { Art: EventPacksArt, wash: 'bg-status-info-wash' },
};
