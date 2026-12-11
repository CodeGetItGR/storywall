'use client';

import { BriefcaseBusiness } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BusinessContactSection } from '@/components/business/BusinessContactSection';
import { BusinessContactSheet } from '@/components/business/BusinessContactSheet';
import { BusinessEventsSection } from '@/components/business/BusinessEventsSection';
import { BusinessHero } from '@/components/business/BusinessHero';
import { BusinessInEventSection } from '@/components/business/BusinessInEventSection';
import { BusinessLoadFailed } from '@/components/business/BusinessLoadFailed';
import { BusinessNotVendor } from '@/components/business/BusinessNotVendor';
import { BusinessProfileSetupCard } from '@/components/business/BusinessProfileSetupCard';
import { BusinessServiceSheet } from '@/components/business/BusinessServiceSheet';
import { BusinessServicesSection } from '@/components/business/BusinessServicesSection';
import { BusinessSkeleton } from '@/components/business/BusinessSkeleton';
import { InquirySheet } from '@/components/business/InquirySheet';
import { ModulePageShell } from '@/components/tools/ModulePageShell';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { BecomePartnerSheet } from '@/components/vendors/BecomePartnerSheet';
import { ServiceSheet } from '@/components/vendors/me/ServiceSheet';
import { VendorProfileSheet } from '@/components/vendors/VendorProfileSheet';
import { useAuth } from '@/hooks/useAuth';
import { useBusinessPage } from '@/hooks/useBusinessPage';
import { useBusinessRowAction } from '@/hooks/useBusinessRowAction';
import { usePublishBusinessSections } from '@/hooks/useBusinessSections';
import { routes } from '@/lib/routes';

// "My business": who the business is, its events, the tools it gets in each event, and every service StoryWall gives it,
// one row each. A row opens that service in its own sheet.
export function BusinessScreen() {
    const t = useTranslations('BusinessPage');
    const tServices = useTranslations('Vendors.services');
    const { user } = useAuth();
    const page = useBusinessPage();
    const { overview, sections, profile, services, contact, becomePartner } = page;
    const logoUrl = profile?.logoUrl ?? null;
    const openRow = useBusinessRowAction(page.openService, becomePartner.openSheet);
    // The sections drawn below, for the phone bar's ☰.
    usePublishBusinessSections({
        ready: !page.isLoading && !page.notVendor && !page.loadFailed && Boolean(overview && sections),
        hasEventTools: page.eventTools.length > 0,
    });

    return (
        <ModulePageShell maxWidth="5xl" title={t('title')} icon={BriefcaseBusiness} backLabel={t('back')} backHref={routes.profile}>
            {page.isLoading ? (
                <BusinessSkeleton />
            ) : page.notVendor ? (
                /* Not a vendor */
                <BusinessNotVendor />
            ) : page.loadFailed || !overview || !sections ? (
                /* Failed */
                <BusinessLoadFailed onRetryAction={page.retry} />
            ) : (
                <div className="flex flex-col gap-8 pb-4 lg:gap-9">
                    {/* Header */}
                    <BusinessHero
                        name={page.name}
                        logoUrl={logoUrl}
                        vendorType={overview.vendorType ?? null}
                        partner={overview.partner}
                        profileState={page.profileState}
                        canEdit={!page.needsProfile}
                        onEditAction={page.openProfile}
                        onRetryProfileAction={page.retryProfile}
                    />

                    {/* Profile setup */}
                    {page.needsProfile && <BusinessProfileSetupCard onSetUpAction={page.openProfile} />}

                    {/* Phones: events, tools, services, contact. Desktop: services on the left, the rest on the right. */}
                    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-16">
                        {/* Events and tools */}
                        <div className="flex min-w-0 flex-col gap-8 lg:col-start-2 lg:row-start-1">
                            {/* Events */}
                            <BusinessEventsSection
                                events={page.events.events}
                                businessType={overview.vendorType ?? null}
                                isLoading={page.events.isLoading}
                                loadFailed={page.events.loadFailed}
                                hasMore={page.events.hasMore}
                                isLoadingMore={page.events.isLoadingMore}
                                onLoadMoreAction={page.events.loadMore}
                                onRetryAction={page.events.retry}
                            />

                            {/* In each event */}
                            {page.eventTools.length > 0 && <BusinessInEventSection tools={page.eventTools} />}
                        </div>

                        {/* Services */}
                        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
                            <BusinessServicesSection
                                rows={page.serviceRows}
                                showPartnerPrompt={sections.partnerPrompt}
                                onOpenAction={openRow}
                                onBecomePartnerAction={becomePartner.openSheet}
                            />
                        </div>

                        {/* Contact */}
                        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
                            <BusinessContactSection onOpenAction={contact.openSheet} />
                        </div>
                    </div>
                </div>
            )}

            {/* Service sheet */}
            {page.service && <BusinessServiceSheet service={page.service} page={page} />}

            {/* Details sheet */}
            {page.profileOpen && overview && (
                <VendorProfileSheet open profile={profile} defaultType={overview.vendorType ?? 'OTHER'} onCloseAction={page.closeProfile} />
            )}

            {/* Inquiry sheet */}
            {page.inquiries.selected && (
                <InquirySheet
                    inquiry={page.inquiries.selected}
                    isSaving={page.inquiries.isSaving}
                    error={page.inquiries.saveError}
                    onSetDoneAction={page.inquiries.setDone}
                    onCloseAction={page.inquiries.close}
                />
            )}

            {/* Print size sheet */}
            {services.editing && (
                <ServiceSheet
                    key={services.editing === 'new' ? 'new' : services.editing.id}
                    item={services.editing}
                    isSaving={services.isSaving}
                    error={services.sheetError}
                    onSaveAction={services.save}
                    onDeleteAction={services.requestDelete}
                    onCloseAction={services.close}
                />
            )}

            {/* Print size delete confirmation */}
            <ConfirmActionModal
                open={services.confirmDelete}
                onCloseAction={services.cancelDelete}
                onConfirmAction={services.confirmRemove}
                title={tServices('deleteTitle')}
                body={tServices('deleteBody')}
                confirmLabel={tServices('deleteConfirm')}
                cancelLabel={tServices('cancel')}
                isConfirming={services.isDeleting}
            />

            {/* Contact sheet */}
            {contact.open && (
                <BusinessContactSheet
                    topic={contact.topic}
                    message={contact.message}
                    topicError={contact.topicError}
                    messageError={contact.messageError}
                    sendError={contact.sendError}
                    sent={contact.sent}
                    isSending={contact.isSending}
                    replyEmail={user?.email?.trim() || null}
                    onTopicChangeAction={contact.setTopic}
                    onMessageChangeAction={contact.setMessage}
                    onSubmitAction={contact.submit}
                    onCloseAction={contact.closeSheet}
                />
            )}

            {/* Partner application */}
            <BecomePartnerSheet
                open={becomePartner.sheetOpen}
                defaults={becomePartner.defaults}
                search={becomePartner.search}
                onCloseAction={becomePartner.closeSheet}
            />
        </ModulePageShell>
    );
}
