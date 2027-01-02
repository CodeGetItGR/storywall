'use client';

import { useTranslations } from 'next-intl';

import { BusinessArt } from '@/components/business/BusinessArt';
import { BusinessEarnings } from '@/components/business/BusinessEarnings';
import { BusinessFeedCardPreview } from '@/components/business/BusinessFeedCardPreview';
import { BusinessInsightsSection } from '@/components/business/BusinessInsightsSection';
import { SERVICE_ART } from '@/components/business/businessServiceArt';
import { GuestInquiriesSection } from '@/components/business/GuestInquiriesSection';
import { Modal } from '@/components/ui/modal';
import { ServicesSection } from '@/components/vendors/me/ServicesSection';
import { VendorMeSection } from '@/components/vendors/me/VendorMeSection';
import { VendorRowsSkeleton } from '@/components/vendors/VendorsSkeletons';
import type { useBusinessPage } from '@/hooks/useBusinessPage';
import type { BusinessService } from '@/lib/business';

type Page = ReturnType<typeof useBusinessPage>;

// One service on its own, in a sheet: what that part of the page used to show, under the service's own title.
export function BusinessServiceSheet({ service, page }: { service: BusinessService; page: Page }) {
    const tBenefits = useTranslations('Vendors.partner.benefits');
    const t = useTranslations('BusinessPage');
    const title = tBenefits(`${service}.title`);

    return (
        <Modal open onClose={page.closeService} variant="sheet" ariaLabel={title} closeLabel={t('contact.close')}>
            <Modal.Body className="px-5 pt-5 pb-6 sm:px-6">
                <ServiceContent service={service} title={title} page={page} />
            </Modal.Body>
        </Modal>
    );
}

function ServiceContent({ service, title, page }: { service: BusinessService; title: string; page: Page }) {
    const { overview, inquiries, services, becomePartner, contact } = page;
    if (!overview) return null;
    // The service's drawing from its row on the page, beside the sheet's title.
    const icon = <BusinessArt art={SERVICE_ART[service]} size="row" />;

    switch (service) {
        case 'inquiries':
            return (
                <GuestInquiriesSection
                    partner={overview.partner}
                    inquiries={inquiries.inquiries}
                    isLoading={inquiries.isLoading}
                    loadFailed={inquiries.loadFailed}
                    hasMore={inquiries.hasMore}
                    isLoadingMore={inquiries.isLoadingMore}
                    onOpenAction={inquiries.open}
                    onLoadMoreAction={inquiries.loadMore}
                    onRetryAction={inquiries.retry}
                    icon={icon}
                />
            );
        case 'printPrices':
            return (
                <ServicesSection
                    approved={services.approved}
                    sizes={services.sizes}
                    canAdd={services.canAdd}
                    needsProfile={services.needsProfile}
                    profileLoading={services.profileLoading}
                    isLoading={services.isLoading}
                    loadFailed={services.loadFailed}
                    error={services.sectionError}
                    includedRow={null}
                    // The page's one "Become a partner" link is by Your services.
                    canApply={false}
                    plain
                    icon={icon}
                    onAddAction={services.openNew}
                    onEditAction={services.openEdit}
                    onBecomePartnerAction={becomePartner.openSheet}
                />
            );
        case 'reach':
            return <BusinessInsightsSection overview={overview} title={title} icon={icon} />;
        case 'feedCard':
            return (
                <VendorMeSection id="business-feed-card-title" title={title} icon={icon} plain>
                    {page.cardPreview && <BusinessFeedCardPreview branding={page.cardPreview} />}
                </VendorMeSection>
            );
        case 'discount':
            return (
                <VendorMeSection id="business-discount-title" title={title} icon={icon} plain>
                    {page.earnings.state === 'loading' && <VendorRowsSkeleton rows={2} />}
                    <BusinessEarnings earnings={page.earnings} onRetryAction={page.retryEarnings} onContactAction={contact.openSheet} />
                </VendorMeSection>
            );
    }
}
