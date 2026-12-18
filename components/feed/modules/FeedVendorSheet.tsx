'use client';

import { useTranslations } from 'next-intl';

import { Modal } from '@/components/ui/modal';
import { VendorListRow } from '@/components/vendors/list/VendorListRow';
import type { VendorRowDto } from '@/lib/api/types';

type FeedVendorSheetProps = {
    vendor: VendorRowDto | null;
    onClose: () => void;
    onOpenLink: (vendor: VendorRowDto) => void;
    onAsk: (vendor: VendorRowDto) => void;
};

// One vendor's full card from the Vendors page (KAN-296), opened from the feed's Vendors block: their banner, logo,
// description, services, links, and a partner's Ask about my date.
export function FeedVendorSheet({ vendor, onClose, onOpenLink, onAsk }: FeedVendorSheetProps) {
    const t = useTranslations('Vendors');

    return (
        <Modal
            open={vendor !== null}
            onClose={onClose}
            variant="sheet"
            size="sm"
            ariaLabel={vendor?.businessName ?? undefined}
            closeLabel={t('manage.close')}
        >
            {vendor && (
                <Modal.Body className="p-0">
                    <ul>
                        <VendorListRow vendor={vendor} onOpenAction={onOpenLink} onAskAction={onAsk} />
                    </ul>
                </Modal.Body>
            )}
        </Modal>
    );
}
