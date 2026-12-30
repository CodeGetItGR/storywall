'use client';

import { AlertTriangle, CalendarClock, Clock3, Pencil, Receipt } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { ActivationDisclosures } from '@/components/checkout/ActivationDisclosures';
import { ActivationEventSummary } from '@/components/checkout/ActivationEventSummary';
import { CollaborationCodeSection } from '@/components/checkout/CollaborationCodeSection';
import { PartnerBrandingNotice } from '@/components/checkout/PartnerBrandingNotice';
import { PriceBreakdownSummary } from '@/components/checkout/PriceBreakdownSummary';
import { WithdrawalConsentSection } from '@/components/checkout/WithdrawalConsentSection';
import { EventOverviewPriceRow } from '@/components/event/create/EventOverviewPriceRow';
import { DraftDeleteSection } from '@/components/manage/DraftDeleteSection';
import { DraftEventDetailsModal } from '@/components/manage/DraftEventDetailsModal';
import { DraftPayBar } from '@/components/manage/DraftPayBar';
import { DraftStartDateModal } from '@/components/manage/DraftStartDateModal';
import { GiftAccountSetup } from '@/components/manage/GiftAccountSetup';
import { TargetedSection } from '@/components/manage/TargetedSection';
import { DurationPicker } from '@/components/plan/DurationPicker';
import { AppLink } from '@/components/ui/AppLink';
import { useDraftActivationCheckout } from '@/hooks/useDraftActivationCheckout';
import { useDraftDuration } from '@/hooks/useDraftDuration';
import { useDraftEventDetails } from '@/hooks/useDraftEventDetails';
import { useDraftStartDate } from '@/hooks/useDraftStartDate';
import { useFlowEvent } from '@/hooks/useFlowEvent';
import { useLocalizedAppEventTypeCopy } from '@/hooks/useLocalizedAppEventTypeCopy';
import { usePlanName } from '@/hooks/usePlanName';
import type {
    CoverageOptionResponseDto,
    EventBillingResponseDto,
    EventTypeConvention,
    PlanTierResponseDto,
    ProjectedCoverageDto,
} from '@/lib/api/types';
import { formatMoney, formatOptionalMoney } from '@/lib/billing';
import { focusFirstUncheckedBox } from '@/lib/createEventSteps';
import { draftInvitationReturnPath } from '@/lib/draftInvitation';
import { trackFlow } from '@/lib/flowTracking';
import { GIFT_ACCOUNT_SECTION_ID } from '@/lib/manageSectionTargets';
import { getOptionPriceDetails } from '@/lib/planTiers';
import { routes } from '@/lib/routes';
import { planProduct } from '@/lib/site/products';

// Shown where a price can't be worked out yet (the draft's duration is off sale).
const UNKNOWN_AMOUNT = '—';
// Wraps the consent boxes so the hint can take the host to the first unticked one.
const DRAFT_CONSENT_ID = 'draft-checkout-consent';

export function OverviewDraftPanel({
    eventId,
    eventTitle,
    eventType,
    startAt,
    endAt,
    asksStartDate,
    asksVenue,
    projectedCoverage,
    currentPlan,
    currentOption,
    savedOptionId,
    durationOptions,
    durationUnavailable,
    canPurchase,
    currency,
    selectedAddons,
    sellsAddons,
    activationTotal,
    wishlistAvailable,
    cancelledCheckout,
    designsInvitation,
    themeSection,
}: {
    eventId: string;
    eventTitle: string;
    eventType: EventTypeConvention;
    startAt: string | null;
    endAt: string | null;
    // A draft without posts or the invitation is paid for without a date, and has none to move.
    asksStartDate: boolean;
    // Whether a missing date is asked for together with the place: only an event that takes guests needs one.
    asksVenue: boolean;
    projectedCoverage: ProjectedCoverageDto | null;
    currentPlan: PlanTierResponseDto | undefined;
    // The draft's duration while it is on sale; null once it was retired.
    currentOption: CoverageOptionResponseDto | null;
    savedOptionId: string | null;
    durationOptions: CoverageOptionResponseDto[];
    durationUnavailable: boolean;
    // Only the event's main host can buy.
    canPurchase: boolean;
    currency: string;
    selectedAddons: EventBillingResponseDto['addons'];
    // The plan has paid add-ons this draft can add or remove.
    sellsAddons: boolean;
    activationTotal: number | null;
    wishlistAvailable: boolean;
    cancelledCheckout: boolean;
    // The invitation can be designed before paying: a link to it, and paying comes back to it.
    designsInvitation: boolean;
    // The theme picker. It saves on its own and renders nothing when the plan has no themes.
    themeSection?: ReactNode;
}) {
    const t = useTranslations('ManagePage');
    const tCreate = useTranslations('CreateEventPage');
    const tCheckoutReview = useTranslations('CheckoutReviewPage');
    const tBilling = useTranslations('EventPlanSettingsPage');
    const planName = usePlanName();
    const locale = useLocale();
    const eventTypeCopy = useLocalizedAppEventTypeCopy();
    const canPay = !asksStartDate || Boolean(startAt);
    const planActivation = currentPlan && currentOption ? getOptionPriceDetails(currentPlan, currentOption) : null;

    const duration = useDraftDuration({
        eventId,
        options: durationOptions,
        currentOptionId: savedOptionId,
        startAt: asksStartDate ? startAt : null,
    });
    // Checkout needs the main host, a duration on sale that covers the start, and no duration save in flight.
    const canCheckout = canPurchase && Boolean(currentOption) && !duration.isSaving && !duration.selectedTooShort;
    // Only quoted once there is a start date too.
    const { consent, partnerBranding, collaborationPreview, breakdown, handleCollaborationPreviewChange, submit, error, startPassed, isPending } =
        useDraftActivationCheckout(eventId, {
            quoteEnabled: canPay && canCheckout,
            startAt,
            returnTo: designsInvitation ? draftInvitationReturnPath(eventId) : undefined,
        });
    const startDate = useDraftStartDate(eventId, { startAt, endAt, coverageEndsAt: projectedCoverage?.coverageEndsAt ?? null });
    const eventDetails = useDraftEventDetails(eventId, { hostingMonths: currentOption?.months, asksVenue });
    const consentReady = consent.consentSatisfied && partnerBranding.satisfied;
    const showConsent = useCallback(() => {
        trackFlow({ name: 'Consent Hint', from: 'draft' });
        focusFirstUncheckedBox(DRAFT_CONSENT_ID);
    }, []);
    useFlowEvent(cancelledCheckout ? { name: 'Checkout Result', result: 'cancelled' } : null);

    // activationTotal already bundles the plan's own (non-collaboration-code) price with
    // whichever add-ons count toward activation (see useEventOverviewPlan). A collaboration
    // code only discounts the plan portion, so swap that portion out rather than replacing
    // the whole total — this keeps add-on charges intact when a code is applied.
    const dueNowMinor =
        collaborationPreview && activationTotal !== null && planActivation
            ? activationTotal - planActivation.amountMinor + collaborationPreview.payableAmountMinor
            : activationTotal;
    const dueNowCurrency = collaborationPreview?.currency ?? currency;
    const dueNowTotalLabel = breakdown
        ? formatMoney(locale, breakdown.totalMinor, breakdown.currency)
        : !currentOption
          ? UNKNOWN_AMOUNT
          : dueNowMinor !== null
            ? formatMoney(locale, dueNowMinor, dueNowCurrency)
            : tCreate('payment.noCharge');

    return (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-8">
            {/* Left: event, pricing, collaboration code */}
            <div className="flex flex-col gap-5">
                {/* Status */}
                <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <Clock3 className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">{t('draft.title')}</p>
                        <p className="mt-1 text-xs leading-relaxed text-ink-muted">{canPay ? t('draft.bodyReadyToPay') : t('draft.body')}</p>
                    </div>
                </div>

                {/* Cancelled payment notice */}
                {cancelledCheckout && (
                    <div className="flex items-start gap-3 rounded-lg bg-amber-50 p-4">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                        <div className="min-w-0 text-sm">
                            <p className="font-semibold text-ink">{tCheckoutReview('intent.activationCancelled.title')}</p>
                            <p className="mt-1 text-ink-muted">{tCheckoutReview('intent.activationCancelled.description')}</p>
                        </div>
                    </div>
                )}

                {/* Invitation */}
                {designsInvitation && (
                    <AppLink
                        href={routes.events.feed(eventId)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-ink focus-ring transition-colors hover:bg-surface-muted sm:self-start"
                    >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        {t('draft.designInvitation')}
                    </AppLink>
                )}

                {/* Event summary */}
                <div className="border-t border-border/70 pt-5">
                    <ActivationEventSummary eventTitle={eventTitle} eventTypeName={eventTypeCopy(eventType).name} startAt={startAt} />
                </div>

                {/* Theme */}
                {themeSection}

                {/* Pricing */}
                <section aria-labelledby="draft-pricing-heading" className="border-t border-border/70 pt-5">
                    <div className="flex items-center gap-1.5">
                        <Receipt className="h-3.5 w-3.5 text-ink-faint" aria-hidden="true" />
                        <h3 id="draft-pricing-heading" className="text-[11px] font-semibold tracking-wide text-ink-faint uppercase">
                            {tCreate('overview.pricing')}
                        </h3>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{tCreate('overview.pricingHint')}</p>

                    <div className="mt-3 divide-y divide-border/70">
                        {currentPlan && (
                            <EventOverviewPriceRow
                                label={planName(currentPlan)}
                                detail={tCreate('overview.planActivation')}
                                amount={breakdown ? '' : planActivation && formatMoney(locale, planActivation.amountMinor, planActivation.currency)}
                                fallback={currentOption ? tCreate('payment.noCharge') : UNKNOWN_AMOUNT}
                            >
                                {/* Duration */}
                                <DurationPicker
                                    options={durationOptions}
                                    value={duration.selectedOptionId}
                                    onChangeAction={duration.changeDuration}
                                    disabled={!canPurchase || duration.isSaving}
                                    disabledOptionIds={duration.tooShortOptionIds}
                                    className="mt-2"
                                />
                                {/* Durations too short for the date */}
                                {canPurchase && duration.tooShortOptionIds.length > 0 && (
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 text-xs">
                                        <p className="text-ink-muted">{t('draft.durationTooShort')}</p>
                                        <button
                                            type="button"
                                            onClick={startDate.open}
                                            className="inline-flex min-h-8 items-center gap-1 font-semibold text-primary-dark underline underline-offset-2"
                                        >
                                            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                                            {t('draft.startDate.action')}
                                        </button>
                                    </div>
                                )}
                                {durationUnavailable && <p className="mt-2 text-xs font-semibold text-amber-700">{t('draft.durationUnavailable')}</p>}
                                {duration.error && <p className="mt-2 text-xs text-rose-600">{duration.error}</p>}
                            </EventOverviewPriceRow>
                        )}
                        {/* The server's breakdown lists the add-ons and discounts itself */}
                        {!breakdown &&
                            selectedAddons.map((addon, index) => (
                                <EventOverviewPriceRow
                                    key={`${addon.code}-${index}`}
                                    label={addon.name}
                                    detail={t('draftModules.once')}
                                    amount={formatOptionalMoney(addon.priceAmountMinor, currency, locale) ?? tBilling('orders.gift')}
                                    fallback={tCreate('payment.noCharge')}
                                />
                            ))}
                        {!breakdown && collaborationPreview && planActivation && (
                            <EventOverviewPriceRow
                                label={tCreate('overview.discount')}
                                detail={tCreate('overview.discountDetail', {
                                    label: collaborationPreview.label,
                                    percent: collaborationPreview.combinedDiscountPercent,
                                })}
                                amount={`-${formatMoney(locale, planActivation.amountMinor - collaborationPreview.payableAmountMinor, collaborationPreview.currency)}`}
                                fallback={tCreate('payment.noCharge')}
                                amountClassName="text-emerald-700"
                            />
                        )}
                    </div>

                    {/* Price breakdown */}
                    {breakdown && (
                        <div className="mt-3">
                            <PriceBreakdownSummary breakdown={breakdown} showTotal={false} />
                        </div>
                    )}

                    {/* Paid add-ons: like buying, only the main host may */}
                    {sellsAddons && canPurchase && (
                        <AppLink
                            href={routes.events.settingsAddons(eventId)}
                            className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary-dark underline underline-offset-2"
                        >
                            {tBilling('addons.manageTitle')}
                        </AppLink>
                    )}
                </section>

                {/* Collaboration code: a preview prices one duration, so a new pick starts it over */}
                {canPay && (
                    <CollaborationCodeSection
                        key={duration.selectedOptionId}
                        collapsible
                        eventId={eventId}
                        onPreviewChangeAction={handleCollaborationPreviewChange}
                        disabled={!canCheckout}
                    />
                )}

                {/* Activation disclosures */}
                {canPay && (
                    <ActivationDisclosures
                        projectedCoverage={projectedCoverage}
                        hasEventDate={asksStartDate}
                        invitationOnly={currentPlan !== undefined && planProduct(currentPlan) === 'INVITATION'}
                    />
                )}

                {/* Gift account: like buying, only the main host may set it (4019 otherwise) */}
                {wishlistAvailable && canPurchase && (
                    <TargetedSection id={GIFT_ACCOUNT_SECTION_ID} className="border-t border-border/70 pt-5">
                        <GiftAccountSetup eventId={eventId} className="" />
                    </TargetedSection>
                )}

                {/* Delete: like buying, only the main host may */}
                {canPurchase && <DraftDeleteSection eventId={eventId} />}
            </div>

            {/* Right: consent and the pay bar. Its box only exists on desktop, so on mobile the bar sticks over the whole panel. */}
            <div className="contents lg:sticky lg:top-24 lg:block lg:rounded-2xl lg:border lg:border-border lg:bg-surface-muted/40 lg:p-5">
                {/* Partner credit and withdrawal consent: right above the button they unlock */}
                {canPay && (
                    <div id={DRAFT_CONSENT_ID} className="flex flex-col gap-4 border-t border-border/70 pt-5 lg:border-0 lg:pt-0">
                        {partnerBranding.notice && (
                            <PartnerBrandingNotice
                                notice={partnerBranding.notice}
                                accepted={partnerBranding.accepted}
                                onChangeAction={partnerBranding.handleChange}
                                vendorOffer={Boolean(collaborationPreview?.vendorOffer)}
                                className=""
                            />
                        )}
                        <WithdrawalConsentSection
                            requestsImmediateStart={consent.requestsImmediateStart}
                            acknowledgesWithdrawalTerms={consent.acknowledgesWithdrawalTerms}
                            staleTerms={consent.staleTerms}
                            onRequestsImmediateStartChangeAction={consent.handleRequestsImmediateStartChange}
                            onAcknowledgesWithdrawalTermsChangeAction={consent.handleAcknowledgesWithdrawalTermsChange}
                            className=""
                        />
                    </div>
                )}

                {/* Pay bar */}
                <DraftPayBar
                    totalLabel={dueNowTotalLabel}
                    error={error}
                    startPassed={startPassed}
                    canPurchase={canPurchase}
                    canPay={canPay}
                    payDisabled={isPending || !canCheckout || !consentReady}
                    isPending={isPending}
                    showConsentHint={canPay && canCheckout && !error && !consentReady}
                    onShowConsentAction={showConsent}
                    onPayAction={submit}
                    onChangeDateAction={startDate.open}
                    onAddDetailsAction={eventDetails.open}
                />
            </div>

            {/* Move the date */}
            {asksStartDate && startAt && <DraftStartDateModal date={startDate} eventType={eventType} />}

            {/* Add the date, and the place when it is needed */}
            {!canPay && <DraftEventDetailsModal details={eventDetails} eventType={eventType} />}
        </div>
    );
}
