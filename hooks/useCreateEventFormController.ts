'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useAuth } from '@/hooks/useAuth';
import { usePreviewCreateEventCode } from '@/hooks/useBilling';
import { useCampaignPriceClock } from '@/hooks/useCampaignPriceClock';
import { useCreateEventGift } from '@/hooks/useCreateEventGift';
import { type CreateEventFlowMode, useCreateEventStepNavigation } from '@/hooks/useCreateEventStepNavigation';
import { useCreateEventTrial, useCreateEventTrialView } from '@/hooks/useCreateEventTrial';
import { useCreateEventWizardDraft } from '@/hooks/useCreateEventWizardDraft';
import { type DraftFeedThemeEvent, useDraftFeedThemeSave } from '@/hooks/useDraftFeedThemeSave';
import { useDurationPicks } from '@/hooks/useDurationPicks';
import { useCreateEvent, useUpdateEvent } from '@/hooks/useEvent';
import { useThemePresetsForType } from '@/hooks/useEventTheme';
import { useFlowEvent } from '@/hooks/useFlowEvent';
import { useMe } from '@/hooks/useMe';
import { usePartnerBrandingConsent } from '@/hooks/usePartnerBrandingConsent';
import { usePlanTiersForEventType } from '@/hooks/usePlanTiersForEventType';
import { useResetOnBfcacheRestore } from '@/hooks/useResetOnBfcacheRestore';
import { useTikTokCheckoutPixel } from '@/hooks/useTikTokPixel';
import { useWithdrawalConsent } from '@/hooks/useWithdrawalConsent';
import { useWizardSaveMyDateThemes } from '@/hooks/useWizardSaveMyDateThemes';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { ERROR_CODES, getErrorCode, getFieldErrors } from '@/lib/api/errors';
import type {
    CheckoutResponseDto,
    CollaborationCodePreviewResponseDto,
    EventRequestDto,
    EventThemeRequestDto,
    EventTypeConvention,
} from '@/lib/api/types';
import { navigateToCheckout } from '@/lib/billing';
import { checkoutAttribution } from '@/lib/campaignAttribution';
import { getInitialSessionTitleKey } from '@/lib/createEventCatalog';
import { boughtPlan, resolveCreateEventPlan } from '@/lib/createEventProducts';
import { usesSaveMyDateThemes } from '@/lib/createEventSaveMyDateTheme';
import {
    adjacentCreateEventStep,
    CREATE_EVENT_CODE_PARAM,
    CREATE_EVENT_OPTION_PARAM,
    CREATE_EVENT_PLAN_PARAM,
    CREATE_EVENT_PRODUCT_PARAM,
    CREATE_EVENT_RUN_PARAM,
    CREATE_EVENT_STEPS,
    CREATE_EVENT_TYPE_PARAM,
    createEventDetailsRequest,
    effectiveThemePresetId,
    focusFirstInvalidField,
    isThemeStepAvailable,
    rememberCreateEventCheckout,
    resolveCreateEventStep,
    resolveCreateEventType,
    stepAfter,
    stepBefore,
    visibleCreateEventSteps,
} from '@/lib/createEventSteps';
import { openingDetails, trialDurations, trialPlan, typedDetailsOf, typedDetailsOfEvent } from '@/lib/createEventTrial';
import { needsAccountStep } from '@/lib/createEventWizardAccount';
import { CREATE_EVENT_STEP_PARAM, hasWizardLinkParams } from '@/lib/createEventWizardUrl';
import { eventWindowFromLocalStart, formatDate, getScheduleDatetimeLocalBounds, isDatetimeLocalAfter, isDatetimeLocalBefore } from '@/lib/datetime';
import { getLatestStartAt, projectCoverage } from '@/lib/eventCoverage';
import { normalizeEventTypeSlug } from '@/lib/eventTypeSlug';
import { flowErrorCode, trackFlow } from '@/lib/flowTracking';
import { invitationExtras } from '@/lib/invitationExtras';
import { trialPlans } from '@/lib/invitationTrial/plans';
import { eventOwnPlan } from '@/lib/ownPlan';
import { forgetPendingFeedTheme, rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';
import { withEnabledModules } from '@/lib/planModules';
import { liveInitialOptions, planAsksDate, planAsksVenue, resolveInitialOption } from '@/lib/planTiers';
import { priceTablePlans, soldPart } from '@/lib/productPicks';
import { routes } from '@/lib/routes';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { parseSiteProduct, planProduct, type SiteProduct } from '@/lib/site/products';
import { checkoutAdTracking } from '@/lib/tiktokClickId';
import { getCurrentTimezone, getSupportedTimezones } from '@/lib/timezones';
import type { CreateEventFormValue, CreateEventStep } from '@/providers/createEvent/CreateEventFormContext';
import { type PublishedTrial, useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

export const CREATE_EVENT_FORM_ID = 'create-event-form';

export function useCreateEventFormController({ mode = 'legacy' }: { mode?: CreateEventFlowMode } = {}): CreateEventFormValue {
    useTikTokCheckoutPixel();
    const isWizard = mode === 'wizard';
    const t = useTranslations('CreateEventPage');
    const locale = useLocale();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isAuthenticated, isBootstrapping, user } = useAuth();
    useMe();
    // Fail closed: submission stays blocked until we positively know the
    // account is verified. `user.emailVerified` is `null` until /api/me
    // resolves, so an in-flight or failed fetch must not read as "verified".
    const isEmailVerified = user?.emailVerified === true;
    const createEvent = useCreateEvent();
    // The design being published, when that is what the wizard is open for: its type and design are given.
    const publishing = useCreateEventTrialContext();
    const isTrial = publishing !== null;
    const published = publishing?.published ?? null;
    const [requestedTypeSlug] = useState(() => (isTrial ? null : normalizeEventTypeSlug(searchParams.get(CREATE_EVENT_TYPE_PARAM))));
    // The wizard picks up where the host left off; a link's own type, plan, duration or code wins.
    const draft = useCreateEventWizardDraft(isWizard, requestedTypeSlug, publishing?.id);
    const saved = draft.initial;
    // The plan saved for a design counts while its extras are the ones it was saved with: others picked since open on theirs.
    const designPicks = publishing?.extras.join() ?? null;
    const [savedPlanCode] = useState(() => (designPicks === null || saved?.designPicks === designPicks ? saved?.planCode : null));
    // The wizard asks a guest or an unverified account to sign in before review; once shown, the step
    // stays in the count for the run (spec 3.1).
    const needsSignIn = isWizard && needsAccountStep(user ? { emailVerified: user.emailVerified, role: user.role } : null);
    // A design has to be on the account too.
    const needsAccount = needsSignIn || (isTrial && !publishing.owned);
    const [accountStepShown, setAccountStepShown] = useState(() => saved?.accountStepShown ?? false);
    // Set during render, not in an effect, so the step never renders once without being counted.
    if (needsSignIn && !isBootstrapping && !accountStepShown) setAccountStepShown(true);
    const showAccountStep = isWizard && (accountStepShown || (needsAccount && !isBootstrapping));
    // A link may pick the product, the plan and its duration (?product=, ?plan=, ?option=); one not on sale falls back.
    const [linkedProduct] = useState(() => parseSiteProduct(searchParams.get(CREATE_EVENT_PRODUCT_PARAM)));
    const [linkedPlanCode] = useState(() => {
        const inLink = searchParams.get(CREATE_EVENT_PLAN_PARAM);
        // A saved plan of another product gives way to the link's product.
        const savedCode = !linkedProduct || saved?.product === linkedProduct ? savedPlanCode : null;
        return inLink ?? savedCode ?? '';
    });
    // The product asked for by the link, else the one saved. A picked plan replaces it (see keptProduct).
    const [requestedProduct, setRequestedProduct] = useState<SiteProduct | null>(
        () => linkedProduct ?? (searchParams.has(CREATE_EVENT_PLAN_PARAM) ? null : (saved?.product ?? null)),
    );
    const [linkedOptionId] = useState(() => searchParams.get(CREATE_EVENT_OPTION_PARAM));
    const durationPicks = useDurationPicks(linkedPlanCode && linkedOptionId ? { [linkedPlanCode]: linkedOptionId } : (saved?.durationPicks ?? {}));
    const previewCreateEventCode = usePreviewCreateEventCode();
    const { data: appConfig, refetch: refetchAppConfig } = useAppConfig();
    const toErrorMessage = useApiErrorMessage();
    const consent = useWithdrawalConsent();

    // A design brings its own title, date and place.
    const [opened] = useState(() => {
        if (!publishing) return saved;
        const own = published ? typedDetailsOfEvent(published.event) : typedDetailsOf(publishing.details);
        return openingDetails(own, saved, isTrial && (published !== null || searchParams.get(CREATE_EVENT_STEP_PARAM) === 'details'));
    });
    const [title, setTitle] = useState(() => opened?.title ?? '');
    // The type picked here; until then, the one the link asked for (see resolveCreateEventType).
    const [eventType, setEventType] = useState<EventTypeConvention | null>(() => (requestedTypeSlug ? null : (saved?.eventType ?? null)));
    const [startAt, setStartAt] = useState(() => opened?.startAt ?? '');
    const [timezone, setTimezone] = useState(() => opened?.timezone || getCurrentTimezone());
    const [locationName, setLocationName] = useState(() => opened?.locationName ?? '');
    const [locationAddress, setLocationAddress] = useState(() => opened?.locationAddress ?? '');
    const [mapsUrl, setMapsUrl] = useState(() => opened?.mapsUrl ?? '');
    // Another tab made the event on another plan than the one reviewed here.
    const [error, setError] = useState<string | null>(() =>
        publishing && published && saved?.planCode && saved.planCode !== published.billing.planTierCode ? publishing.texts.planChosen : null,
    );
    const [selectedPlanCode, setSelectedPlanCode] = useState(linkedPlanCode);
    const [themePresetId, setThemePresetId] = useState<string | null>(() => saved?.themePresetId ?? null);
    // The Save my date theme picked on the wizard's Theme step (KAN-345); null until the host picks one.
    const [saveMyDateThemeSlug, setSaveMyDateThemeSlug] = useState<string | null>(() => saved?.saveMyDateThemeSlug ?? null);
    const [createdDraftEventId, setCreatedDraftEventId] = useState<string | null>(null);
    // The draft as created, for saving its feed's Save my date theme on a later try too.
    const [createdDraftEvent, setCreatedDraftEvent] = useState<DraftFeedThemeEvent | null>(null);
    // What the draft was created with, so a duration changed afterwards is
    // saved to it before checkout.
    const [createdDraftSelection, setCreatedDraftSelection] = useState<{
        planCode: string;
        optionId: string;
        title: string;
        startAt: string;
        themePresetId: string | null;
    } | null>(null);
    // Checkout refused the draft because its start date has passed (3035).
    const [startPassed, setStartPassed] = useState(false);
    const updateDraft = useUpdateEvent(createdDraftEventId);
    // A link may carry a discount code (?code=); the field opens with it filled (EventOverviewDiscountCode).
    const [checkoutCode, setCheckoutCode] = useState(() => searchParams.get(CREATE_EVENT_CODE_PARAM)?.trim() ?? saved?.checkoutCode ?? '');
    // The code applied, its preview, and what it was priced for.
    const [appliedCode, setAppliedCode] = useState<{ code: string; preview: CollaborationCodePreviewResponseDto; pricedFor: string } | null>(null);
    const [checkoutCodeError, setCheckoutCodeError] = useState<string | null>(null);
    const [isCheckoutPending, setIsCheckoutPending] = useState(false);
    useResetOnBfcacheRestore(
        useCallback(() => {
            createEvent.reset();
            setIsCheckoutPending(false);
        }, [createEvent]),
    );

    const run = searchParams.get(CREATE_EVENT_RUN_PARAM);
    // Public config should already contain only enabled rows. Keep the picker
    // fail-closed if a stale or malformed response includes a disabled type.
    const eventTypes = appConfig?.eventTypes.filter((eventType) => eventType.isEnabled) ?? [];
    const requestedStep = resolveCreateEventStep(
        // A link to a product opens on the plan step, so the host sees it, wherever the saved run had got to.
        searchParams.get('step') ?? (isWizard && !linkedProduct ? (saved?.step ?? null) : null),
        eventTypes.map((type) => type.eventTypeKey),
        requestedTypeSlug,
    );
    const step = isTrial && requestedStep === 'type' ? 'plan' : requestedStep;
    const modules = appConfig?.modules ?? [];
    const media = appConfig?.media ?? null;

    const fieldErrors = getFieldErrors(createEvent.error);
    const resolvedEventType = resolveCreateEventType(
        eventTypes.map((type) => type.eventTypeKey),
        eventType,
        requestedTypeSlug,
    );
    const selectedEventType = publishing?.eventType ?? resolvedEventType;
    // Not before the config: the type isn't known until then, and WEDDING's plans would be fetched for nothing.
    // The wizard shows plans before sign-up; the old flow only ever runs signed in.
    const planTiersQuery = usePlanTiersForEventType(selectedEventType, (isAuthenticated || isWizard) && Boolean(appConfig), isWizard);
    // A plan with no duration on sale can't be bought, so it isn't offered.
    const configModules = appConfig?.modules;
    const typePlans = useMemo(
        () => withEnabledModules(planTiersQuery.data ?? [], configModules ?? []).filter((plan) => liveInitialOptions(plan).length > 0),
        [configModules, planTiersQuery.data],
    );
    // Again when a campaign starts or ends, which can change what an invitation with extras is bought as.
    const plansOnSale = useCampaignPriceClock(typePlans) ?? typePlans;
    // A design is published on a plan that fits it; once it is an event, only on that event's own.
    const isTypeOnSale = eventTypes.some((type) => type.eventTypeKey === selectedEventType);
    const ownBilling = published?.billing ?? null;
    const offeredPlans = useMemo(() => {
        if (!isTrial) return plansOnSale;
        if (!ownBilling) return isTypeOnSale ? trialPlans(plansOnSale) : [];
        const ownPlan = eventOwnPlan(planTiersQuery.data ?? [], ownBilling);
        return withEnabledModules(ownPlan ? [ownPlan] : [], configModules ?? []).filter((plan) => liveInitialOptions(plan).length > 0);
    }, [configModules, isTrial, isTypeOnSale, ownBilling, planTiersQuery.data, plansOnSale]);
    // The event's own plan may not be on sale, so it keeps a clock of its own.
    const eventPlans = useCampaignPriceClock(offeredPlans) ?? offeredPlans;
    // Of a product this event type sells only part of, the rest is what the step opens on.
    const asked = useMemo(() => soldPart(eventPlans, isTrial ? null : requestedProduct), [eventPlans, isTrial, requestedProduct]);
    // A design opens on the plan of what was picked in its guide and editor.
    const askedPlan = publishing
        ? (eventPlans.find((plan) => plan.code === selectedPlanCode) ??
          invitationExtras(eventPlans, publishing.extras)?.plan ??
          trialPlan(eventPlans, publishing.used))
        : resolveCreateEventPlan(eventPlans, { planCode: selectedPlanCode, product: asked.product });
    const pickedDurations = useMemo(() => {
        if (!isTrial) return durationPicks.picks;
        const own = ownBilling ? { [ownBilling.planTierCode]: ownBilling.coverageOptionId } : {};
        return trialDurations(eventPlans, { ...own, ...durationPicks.picks });
    }, [durationPicks.picks, eventPlans, isTrial, ownBilling]);
    const askedOption = askedPlan ? resolveInitialOption(askedPlan, pickedDurations[askedPlan.code]) : null;
    // What is ticked is bought as it is where every price comes from a price table.
    const isTicked = useMemo(() => priceTablePlans(plansOnSale) !== null, [plansOnSale]);
    // The old page sells every plan by itself, and the plan of an event can't change.
    const { plan: selectedPlan, option: selectedOption } =
        isWizard && !published && !isTicked ? boughtPlan(eventPlans, askedPlan, askedOption) : { plan: askedPlan, option: askedOption };
    const shownDurations = selectedPlan && selectedOption ? { ...pickedDurations, [selectedPlan.code]: selectedOption.id } : pickedDurations;
    // The product to stay on for another event type and after a reload: the picked plan's, else the one asked for. A
    // plan the wizard chose by itself says nothing about what the host wants.
    const keptProduct = selectedPlan && selectedPlan.code === selectedPlanCode ? planProduct(selectedPlan) : requestedProduct;
    const selectedCode = selectedPlan?.code ?? selectedPlanCode;
    // A code counts only for the type, plan and duration it was priced for, also when they change by themselves (a plan
    // that leaves the sale).
    const codeSelection = [selectedEventType, selectedCode, selectedOption?.id].join(':');
    const liveCode = appliedCode?.pricedFor === codeSelection ? appliedCode : null;
    const appliedCheckoutCode = liveCode?.code ?? null;
    const checkoutCodePreview = liveCode?.preview ?? null;
    // A branded partner's code asks for the partner credit before checkout.
    const partnerBranding = usePartnerBrandingConsent(checkoutCodePreview?.partnerBranding ?? null);
    // A design is never bought as a gift.
    const gift = useCreateEventGift(isTrial ? undefined : selectedPlan, isTrial ? null : (saved?.gift ?? null));
    // As a wall preset's pick does, a new pick clears the error a withdrawn theme left.
    const onPickSaveMyDateTheme = useCallback((slug: string) => {
        setSaveMyDateThemeSlug(slug);
        setError(null);
    }, []);
    // A Save my date plan in the wizard picks a Save my date theme instead of a wall preset (KAN-345).
    const usesSmdThemes = !isTrial && usesSaveMyDateThemes({ isWizard, plan: selectedPlan });
    const saveMyDateThemes = useWizardSaveMyDateThemes({
        uses: usesSmdThemes,
        eventType: selectedEventType,
        picked: saveMyDateThemeSlug,
        onPick: onPickSaveMyDateTheme,
    });
    const { save: saveDraftFeedTheme, refreshThemes: refreshSaveMyDateThemes } = useDraftFeedThemeSave(selectedEventType);
    const planHasTheme = !isTrial && !usesSmdThemes && (selectedPlan?.moduleKeys.includes('theme') ?? false);
    const themePresetsQuery = useThemePresetsForType(planHasTheme ? selectedEventType : null, isWizard);
    const themePresets = planHasTheme ? themePresetsQuery.data : undefined;
    const themeStepAvailable = usesSmdThemes
        ? saveMyDateThemes.available
        : isThemeStepAvailable({ planHasTheme, isLoading: themePresetsQuery.isLoading, presets: themePresets });
    const selectedThemePresetId = effectiveThemePresetId(themePresetId, themePresets);
    // The wizard asks for the date and place on every product: the event is held by them. The old page asks only what
    // the plan needs.
    const asksDate = isWizard || planAsksDate(selectedPlan);
    const asksVenue = isWizard || planAsksVenue(selectedPlan);
    const { reset: resetGift, saveToDraft: saveGiftToDraft } = gift;
    const initialSessionTitleKey = getInitialSessionTitleKey(selectedEventType);
    const initialSessionTitle = t.has(initialSessionTitleKey) ? t(initialSessionTitleKey) : undefined;
    const timezoneOptions = useMemo(() => getSupportedTimezones(), []);
    const isTimezoneValid = timezoneOptions.includes(timezone);
    // The server fills endAt (startAt + 24h) when it is omitted; the form only asks for a start.
    // No event exists yet, so there is no server projection to read; estimate
    // from the picked duration instead. Coverage runs from payment, not from the start.
    const coverageIfPaidNow = useMemo(() => projectCoverage({ hostingMonths: selectedOption?.months }), [selectedOption?.months]);
    const latestStartAt = getLatestStartAt(coverageIfPaidNow?.coverageEndsAt, appConfig?.coverage.minDaysAfterStart);
    const { startAtMin, startAtMax } = getScheduleDatetimeLocalBounds({ startAt, latestStartAt });
    const scheduleIssue =
        startAt && isDatetimeLocalBefore(startAt, startAtMin)
            ? 'start_past'
            : startAt && latestStartAt && isDatetimeLocalAfter(startAt, startAtMax)
              ? 'start_too_far'
              : null;
    const scheduleError =
        scheduleIssue === 'start_past'
            ? t('validation.startInPast')
            : scheduleIssue === 'start_too_far' && latestStartAt
              ? t('validation.startTooFarAhead', { date: formatDate(locale, latestStartAt, { dateStyle: 'medium' }) })
              : null;
    useFlowEvent(appConfig ? { name: 'Create Step', step, type: selectedEventType } : null);
    useFlowEvent(asksDate && scheduleIssue ? { name: 'Create Blocked', reason: scheduleIssue } : null);
    const projectedCoverage = asksDate && scheduleError ? null : coverageIfPaidNow;
    const timezoneError = timezone && !isTimezoneValid ? t('validation.invalidTimezone') : null;
    const trimmedTitle = title.trim();
    const trimmedLocationName = locationName.trim();
    const trimmedLocationAddress = locationAddress.trim();

    const canReachPlan = isTrial || eventTypes.length > 0;
    const canReachDetails = canReachPlan && Boolean(selectedCode && selectedOption);
    // What was typed for another plan stays in the form, and counts only on a plan that asks for it.
    const hasRequiredDate = !asksDate || Boolean(startAt && isTimezoneValid && !scheduleError);
    const hasRequiredVenue = !asksVenue || Boolean(trimmedLocationName && trimmedLocationAddress);
    const canSubmitDetails = Boolean(trimmedTitle && hasRequiredDate && hasRequiredVenue && gift.isValid);
    // Publishing a design asks only for what is missing or refused, and for all of it once the step was opened.
    const [detailsOpened, setDetailsOpened] = useState(false);
    if (isTrial && step === 'details' && !detailsOpened) setDetailsOpened(true);
    // The old page leaves the details step out when the plan asks for no date, and asks for the title on
    // the overview step.
    const detailsStepShown = isTrial ? detailsOpened || step === 'details' || !canSubmitDetails : asksDate;
    const steps = useMemo(() => {
        const shown = visibleCreateEventSteps(themeStepAvailable, showAccountStep, detailsStepShown);
        return isTrial ? shown.filter((entry) => entry !== 'type') : shown;
    }, [detailsStepShown, isTrial, showAccountStep, themeStepAvailable]);
    // Without a details step, the title is asked on the overview step itself.
    const canReachOverview = canReachDetails && (!detailsStepShown || canSubmitDetails);
    // While the account still needs signing in, review isn't reachable yet: the account step is.
    const reachableStep: CreateEventStep = canReachOverview
        ? needsAccount
            ? 'account'
            : 'overview'
        : canReachDetails
          ? 'details'
          : canReachPlan
            ? 'plan'
            : 'type';

    const navigation = useCreateEventStepNavigation(mode, run);
    const goToStep = useCallback((nextStep: CreateEventStep) => navigation.push(nextStep), [navigation]);

    const goToType = useCallback(() => goToStep('type'), [goToStep]);
    const goToPlan = useCallback(() => goToStep('plan'), [goToStep]);
    const goToDetails = useCallback(() => goToStep('details'), [goToStep]);
    const goToTheme = useCallback(() => goToStep('theme'), [goToStep]);
    const goToOverview = useCallback(() => goToStep('overview'), [goToStep]);
    // The step after this one among the steps shown (details → theme → account → review).
    const goToNextStep = useCallback(() => {
        const next = stepAfter(step, steps);
        if (next) goToStep(next);
    }, [goToStep, step, steps]);
    // The old page's footer Back: the step before this one among the steps shown.
    const goToPreviousStep = useCallback(() => goToStep(adjacentCreateEventStep(steps, step, -1)), [goToStep, step, steps]);
    // The top-left Back: the step before this one among the steps shown, over a finished account step.
    const goBack = useCallback(() => {
        const previous = stepBefore(step, steps, !needsAccount);
        if (previous) navigation.back(previous);
    }, [navigation, needsAccount, step, steps]);

    useEffect(() => {
        if (step === 'type') {
            void refetchAppConfig();
        }
    }, [refetchAppConfig, step]);

    useEffect(() => {
        // Until the config and the type's plans load, no step past the type (or plan) one looks
        // reachable: a link straight to a later step (a landing plan card opens on details) must not
        // be sent back meanwhile. Nor while the session loads: who needs the account step isn't known yet.
        if (!appConfig || planTiersQuery.isLoading || isBootstrapping) return;
        if (CREATE_EVENT_STEPS.indexOf(step) > CREATE_EVENT_STEPS.indexOf(reachableStep)) {
            navigation.replace(reachableStep);
        } else if (step === 'details' && !detailsStepShown) {
            // Nothing to fill in for this plan: on to the next step shown.
            navigation.replace(themeStepAvailable ? 'theme' : showAccountStep ? 'account' : 'overview');
        } else if (step === 'theme' && !themeStepAvailable) {
            // Nothing to pick for this plan or type, or the list failed: skip ahead.
            navigation.replace(showAccountStep ? 'account' : 'overview');
        } else if (step === 'account' && !showAccountStep) {
            // The old flow, or an account that never needed it (a legacy or shared link).
            navigation.replace('overview');
        }
    }, [
        appConfig,
        detailsStepShown,
        isBootstrapping,
        navigation,
        planTiersQuery.isLoading,
        reachableStep,
        showAccountStep,
        step,
        themeStepAvailable,
    ]);

    // The pop-up opens on a URL with no step (it resumes the saved one). Write the step into that entry,
    // so going Back to it later shows that step instead of resuming wherever the host got to. The link's own choices
    // leave the URL with it, once the config has told which type they are for: a reload then keeps what the host
    // picked since.
    const hasStepParam = searchParams.has(CREATE_EVENT_STEP_PARAM);
    const hasLinkParams = hasWizardLinkParams(searchParams);
    useEffect(() => {
        if (!isWizard || !run) return;
        if (hasLinkParams ? Boolean(appConfig) : !hasStepParam) navigation.replace(step);
    }, [appConfig, hasLinkParams, hasStepParam, isWizard, navigation, run, step]);

    const onSelectEventType = useCallback(
        (type: EventTypeConvention) => {
            if (type === selectedEventType) return;
            setEventType(type);
            setSelectedPlanCode('');
            setRequestedProduct(keptProduct);
            setThemePresetId(null);
            setSaveMyDateThemeSlug(null);
            setTitle('');
            setStartAt('');
            setTimezone(getCurrentTimezone());
            setLocationName('');
            setLocationAddress('');
            setMapsUrl('');
            setError(null);
            setCreatedDraftEventId(null);
            setCreatedDraftEvent(null);
            setCreatedDraftSelection(null);
            resetGift();
            durationPicks.resetPicks();
            setCheckoutCode('');
            setAppliedCode(null);
            setCheckoutCodeError(null);
            setIsCheckoutPending(false);
        },
        [durationPicks, keptProduct, resetGift, selectedEventType],
    );

    const onTitleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value), []);
    const onStartAtChange = useCallback((value: string) => setStartAt(value), []);
    const onTimezoneChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setTimezone(e.target.value), []);
    const onLocationNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setLocationName(e.target.value), []);
    const onLocationAddressChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setLocationAddress(e.target.value), []);
    const onMapsUrlChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => setMapsUrl(e.target.value), []);
    const onSelectThemePreset = useCallback((presetId: string | null) => {
        setThemePresetId(presetId);
        setError(null);
    }, []);

    const onOtherPlan = useCallback(
        ({ billing }: PublishedTrial) => {
            setSelectedPlanCode(billing.planTierCode);
            durationPicks.pickDuration(billing.planTierCode, billing.coverageOptionId);
        },
        [durationPicks],
    );
    const {
        saveDetails: saveTrialDetails,
        isSavingDetails,
        prepare: prepareTrial,
        receptionMove,
    } = useCreateEventTrial({
        createEvent,
        startMove: saved?.receptionMove ?? null,
        onError: setError,
        onDetailsRefused: goToDetails,
        onMapsUrl: setMapsUrl,
        onOtherPlan,
    });
    const trialView = useCreateEventTrialView(plansOnSale, selectedPlan, selectedOption, isSavingDetails);
    const typed = useMemo(
        () => ({ title, startAt, timezone, locationName, locationAddress, mapsUrl }),
        [locationAddress, locationName, mapsUrl, startAt, timezone, title],
    );

    const { save: saveDraft, clear: clearDraft } = draft;
    useEffect(() => {
        if (!isWizard) return;
        saveDraft({
            run,
            step,
            eventType: eventType ?? (requestedTypeSlug ? selectedEventType : null),
            product: keptProduct,
            planCode: isTrial ? selectedCode : selectedPlanCode,
            ...(designPicks !== null && { designPicks }),
            durationPicks: durationPicks.picks,
            title,
            startAt,
            timezone,
            locationName,
            locationAddress,
            mapsUrl,
            themePresetId,
            saveMyDateThemeSlug,
            gift: { isGift: gift.isGift, details: gift.details.value },
            checkoutCode,
            accountStepShown,
            ...(receptionMove && { receptionMove }),
        });
    }, [
        accountStepShown,
        checkoutCode,
        designPicks,
        durationPicks.picks,
        eventType,
        gift.details.value,
        gift.isGift,
        isTrial,
        isWizard,
        keptProduct,
        locationAddress,
        locationName,
        mapsUrl,
        receptionMove,
        requestedTypeSlug,
        run,
        saveDraft,
        saveMyDateThemeSlug,
        selectedCode,
        selectedEventType,
        selectedPlanCode,
        startAt,
        step,
        themePresetId,
        timezone,
        title,
    ]);

    // A code preview prices one plan at one duration, so it goes stale when
    // either changes. The typed code stays so the host can apply it again.
    const clearCheckoutCodePreview = useCallback(() => {
        setAppliedCode(null);
        setCheckoutCodeError(null);
        previewCreateEventCode.reset();
    }, [previewCreateEventCode]);

    const pickPlan = useCallback(
        (code: string) => {
            setSelectedPlanCode(code);
            // If this plan leaves the sale, another of its product takes its place.
            const plan = eventPlans.find((entry) => entry.code === code);
            setRequestedProduct(plan ? planProduct(plan) : null);
        },
        [eventPlans],
    );

    const onSelectPlan = useCallback(
        (code: string) => {
            if (code !== selectedCode) clearCheckoutCodePreview();
            pickPlan(code);
        },
        [clearCheckoutCodePreview, pickPlan, selectedCode],
    );

    // Picking a duration on a card also picks that card's plan.
    const onSelectPlanDuration = useCallback(
        (code: string, optionId: string) => {
            if (code !== selectedCode || optionId !== selectedOption?.id) clearCheckoutCodePreview();
            pickPlan(code);
            durationPicks.pickDuration(code, optionId);
        },
        [clearCheckoutCodePreview, durationPicks, pickPlan, selectedCode, selectedOption?.id],
    );

    const onCheckoutCodeChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            setCheckoutCode(e.target.value);
            clearCheckoutCodePreview();
            setError(null);
        },
        [clearCheckoutCodePreview],
    );

    // Closing the field drops the code with it, so no unseen discount stays applied.
    const clearCheckoutCode = useCallback(() => {
        setCheckoutCode('');
        clearCheckoutCodePreview();
        previewCreateEventCode.reset();
    }, [clearCheckoutCodePreview, previewCreateEventCode]);

    const applyCheckoutCode = useCallback(async () => {
        const trimmedCode = checkoutCode.trim();
        if (!trimmedCode || !selectedCode || !selectedOption) return;
        setCheckoutCodeError(null);
        setAppliedCode(null);

        try {
            const preview = await previewCreateEventCode.mutateAsync({
                eventType: selectedEventType,
                planTierCode: selectedCode,
                coverageOptionId: selectedOption.id,
                collaborationCode: trimmedCode,
            });
            setAppliedCode({ code: trimmedCode, preview, pricedFor: codeSelection });
        } catch (err) {
            setCheckoutCodeError(toErrorMessage(err, t('collaboration.invalid')));
        }
    }, [checkoutCode, codeSelection, previewCreateEventCode, selectedCode, selectedEventType, selectedOption, t, toErrorMessage]);

    // Both ways out of the review start here: the event is created unpaid, or brought up to date with what was picked since,
    // with its theme and gift. Returns its id, or null when something stopped it (the error is on the form already).
    // onReady: as soon as the event exists, before its theme and gift are saved.
    const prepareDraft = useCallback(
        async (onReady?: (eventId: string) => void): Promise<string | null> => {
            if (!selectedOption) return null;
            if (isTrial) {
                if (!selectedPlan) return null;
                setIsCheckoutPending(true);
                const eventId = await prepareTrial({
                    typed,
                    plan: selectedPlan,
                    option: selectedOption,
                    initialSessionTitle,
                });
                if (!eventId) setIsCheckoutPending(false);
                return eventId;
            }
            // A host can't move a draft to another plan, so a plan picked since the draft was created gets its own
            // draft (as a changed event type does). The old one stays among the host's events, unpaid.
            const existingDraft = createdDraftSelection?.planCode === selectedCode ? createdDraftSelection : null;
            let eventId = existingDraft ? createdDraftEventId : null;
            let draftEvent = existingDraft ? createdDraftEvent : null;
            // A plan that doesn't ask for a date has none, whatever was typed before switching to it.
            const draftStartAt = asksDate ? startAt : '';

            if (!eventId) {
                const input: EventRequestDto = {
                    title: trimmedTitle,
                    planTierCode: selectedCode,
                    coverageOptionId: selectedOption.id,
                    eventType: selectedEventType,
                    visibility: 'PRIVATE',
                    ...createEventDetailsRequest(
                        { date: asksDate, venue: asksVenue },
                        {
                            startAt,
                            timezone,
                            locationName: trimmedLocationName,
                            locationAddress: trimmedLocationAddress,
                            mapsUrl,
                            initialSessionTitle,
                        },
                    ),
                    brandingSettings: {},
                    themePresetId: selectedThemePresetId ?? undefined,
                };

                try {
                    setIsCheckoutPending(true);
                    const event = await createEvent.mutateAsync(input);
                    eventId = event.id;
                    draftEvent = event;
                    setCreatedDraftEventId(event.id);
                    setCreatedDraftEvent(event);
                    setCreatedDraftSelection({
                        planCode: selectedCode,
                        optionId: selectedOption.id,
                        title: trimmedTitle,
                        startAt: draftStartAt,
                        themePresetId: selectedThemePresetId,
                    });
                } catch (err) {
                    setIsCheckoutPending(false);
                    trackFlow({ name: 'Checkout Error', from: 'wizard', code: flowErrorCode(err) });
                    const errors = getFieldErrors(err) ?? {};
                    if (asksDate && Object.keys(errors).length > 0) {
                        goToStep('details');
                        return null;
                    }
                    // The title's field shows its own error on the overview step.
                    if (errors.title) return null;
                    // The picked theme was archived or withdrawn since the list loaded: back to the step with a fresh list.
                    if (getErrorCode(err) === ERROR_CODES.THEME_PRESET_NOT_SELECTABLE) {
                        setThemePresetId(null);
                        void themePresetsQuery.refetch();
                        setError(toErrorMessage(err));
                        goToStep('theme');
                        return null;
                    }
                    setError(toErrorMessage(err));
                    return null;
                }
            }

            onReady?.(eventId);

            // The draft exists already: a title, duration or start picked since then is saved
            // to it first, because checkout charges the draft's duration and dates.
            const durationChanged = Boolean(existingDraft && existingDraft.optionId !== selectedOption.id);
            const startChanged = Boolean(draftStartAt && existingDraft && existingDraft.startAt !== draftStartAt);
            const titleChanged = Boolean(existingDraft && existingDraft.title !== trimmedTitle);
            if (existingDraft && (durationChanged || startChanged || titleChanged)) {
                const dates = startChanged ? eventWindowFromLocalStart(startAt) : null;
                try {
                    setIsCheckoutPending(true);
                    await updateDraft.mutateAsync({
                        ...(titleChanged ? { title: trimmedTitle } : {}),
                        ...(durationChanged ? { coverageOptionId: selectedOption.id } : {}),
                        ...(dates ?? {}),
                    });
                    setCreatedDraftSelection({
                        ...existingDraft,
                        title: trimmedTitle,
                        optionId: durationChanged ? selectedOption.id : existingDraft.optionId,
                        startAt: draftStartAt || existingDraft.startAt,
                    });
                } catch (updateError) {
                    setIsCheckoutPending(false);
                    setError(toErrorMessage(updateError));
                    return null;
                }
            }

            // A theme picked or cleared after the draft was created is saved to it too.
            if (existingDraft && existingDraft.themePresetId !== selectedThemePresetId) {
                try {
                    setIsCheckoutPending(true);
                    const body: EventThemeRequestDto = { presetId: selectedThemePresetId };
                    await api.put(endpoints.events.theme(eventId), body);
                    setCreatedDraftSelection({ ...existingDraft, themePresetId: selectedThemePresetId });
                } catch (themeError) {
                    setIsCheckoutPending(false);
                    setError(toErrorMessage(themeError));
                    return null;
                }
            }

            // The Save my date theme goes on the draft's feed (KAN-345). A withdrawn theme sends the host back to pick
            // again; any other failure never blocks payment: the feed tries again after checkout.
            const smdSlug = saveMyDateThemes.pickedSlug;
            if (usesSmdThemes && smdSlug && draftEvent) {
                setIsCheckoutPending(true);
                const result = await saveDraftFeedTheme(draftEvent, selectedPlan?.moduleKeys ?? [], smdSlug);
                if (result.status === 'withdrawn') {
                    setIsCheckoutPending(false);
                    setSaveMyDateThemeSlug(null);
                    forgetPendingFeedTheme(eventId);
                    refreshSaveMyDateThemes();
                    // The same message a withdrawn wall preset shows.
                    setError(toErrorMessage(result.error));
                    goToStep('theme');
                    return null;
                }
                if (result.status === 'failed') rememberPendingFeedTheme(eventId, smdSlug);
                // An earlier try's theme must not replace this one on the feed.
                else forgetPendingFeedTheme(eventId);
            }

            // A gift is declared on the draft before paying for it.
            try {
                setIsCheckoutPending(true);
                await saveGiftToDraft(eventId);
            } catch (giftError) {
                setIsCheckoutPending(false);
                setError(toErrorMessage(giftError));
                return null;
            }

            return eventId;
        },
        [
            asksDate,
            asksVenue,
            createEvent,
            createdDraftEvent,
            createdDraftEventId,
            createdDraftSelection,
            goToStep,
            initialSessionTitle,
            isTrial,
            mapsUrl,
            prepareTrial,
            refreshSaveMyDateThemes,
            saveDraftFeedTheme,
            saveGiftToDraft,
            saveMyDateThemes.pickedSlug,
            selectedCode,
            selectedEventType,
            selectedOption,
            selectedPlan,
            selectedThemePresetId,
            startAt,
            themePresetsQuery,
            timezone,
            toErrorMessage,
            trimmedLocationAddress,
            trimmedLocationName,
            trimmedTitle,
            typed,
            updateDraft,
            usesSmdThemes,
        ],
    );

    // The invitation can be designed before paying for a product that has it. A gift is paid for by its giver first. A
    // server that leaves `product` out of a plan can't do this yet.
    const canDesignFirst =
        isWizard &&
        !isTrial &&
        step === 'overview' &&
        isEmailVerified &&
        canSubmitDetails &&
        Boolean(selectedOption) &&
        !gift.isGift &&
        selectedPlan?.product !== undefined &&
        (selectedPlan?.moduleKeys.includes(SAVE_MY_DATE_MODULE_KEY) ?? false);
    const designFirst = useCallback(async () => {
        if (!canDesignFirst) return;
        setError(null);
        setStartPassed(false);
        const smdSlug = usesSmdThemes ? saveMyDateThemes.pickedSlug : null;
        const eventId = await prepareDraft((id) => {
            // Back, and a reload from now on, open the invitation instead of an emptied wizard or a second event. The theme
            // waits for the invitation until it is saved here.
            if (run) rememberCreateEventCheckout(run, id, { designed: true });
            if (smdSlug) rememberPendingFeedTheme(id, smdSlug);
        });
        if (!eventId) return;
        // The next wizard starts fresh.
        clearDraft();
        // Its setup guide opens by itself.
        router.push(routes.events.feed(eventId));
    }, [canDesignFirst, clearDraft, prepareDraft, router, run, saveMyDateThemes.pickedSlug, usesSmdThemes]);

    const handleSubmit = useCallback(
        async (e: React.SubmitEvent<HTMLFormElement>) => {
            e.preventDefault();
            setError(null);
            setStartPassed(false);
            if (step === 'details') {
                if (!canSubmitDetails) focusFirstInvalidField(CREATE_EVENT_FORM_ID);
                else if (await saveTrialDetails(typed)) goToNextStep();
                return;
            }
            if (step !== 'overview') return;
            if (!isEmailVerified || !consent.consentSatisfied || !partnerBranding.satisfied || !selectedOption || !canSubmitDetails) return;

            const eventId = await prepareDraft();
            if (!eventId) return;

            setIsCheckoutPending(true);
            try {
                const checkout = await api.post<CheckoutResponseDto>(endpoints.events.checkout(eventId), {
                    ...(appliedCheckoutCode ? { collaborationCode: appliedCheckoutCode } : {}),
                    ...partnerBranding.requestFields,
                    ...checkoutAttribution(),
                    ...checkoutAdTracking(),
                    requestsImmediateStart: consent.requestsImmediateStart,
                    acknowledgesWithdrawalTerms: consent.acknowledgesWithdrawalTerms,
                    termsVersion: consent.termsVersion!,
                });
                // Back from checkout then opens the draft instead of an emptied wizard.
                if (run) rememberCreateEventCheckout(run, eventId, { designed: isTrial });
                // The run is done: the next wizard starts fresh, and Back from checkout opens the draft.
                if (isWizard) clearDraft();
                trackFlow({ name: 'Checkout Open', from: 'wizard', plan: selectedCode });
                if (isTrial) navigateToCheckout(eventId, checkout, undefined, routes.events.feed(eventId, { view: 'invitation' }));
                else navigateToCheckout(eventId, checkout);
            } catch (checkoutError) {
                setIsCheckoutPending(false);
                trackFlow({ name: 'Checkout Error', from: 'wizard', code: flowErrorCode(checkoutError) });
                if (consent.handleCheckoutError(checkoutError)) return;
                // The duration was retired after it was picked: reload the plans
                // so the host can choose one that is still on sale.
                if (getErrorCode(checkoutError) === ERROR_CODES.COVERAGE_OPTION_UNAVAILABLE) void planTiersQuery.refetch();
                setStartPassed(getErrorCode(checkoutError) === ERROR_CODES.EVENT_START_PASSED);
                setError(toErrorMessage(checkoutError));
            }
        },
        [
            appliedCheckoutCode,
            canSubmitDetails,
            clearDraft,
            consent,
            goToNextStep,
            isEmailVerified,
            isTrial,
            isWizard,
            partnerBranding,
            planTiersQuery,
            prepareDraft,
            run,
            saveTrialDetails,
            selectedCode,
            selectedOption,
            step,
            toErrorMessage,
            typed,
        ],
    );

    return {
        formId: CREATE_EVENT_FORM_ID,
        step,
        handleSubmit,
        goToStep,
        goToType,
        goToPlan,
        goToDetails,
        goToTheme,
        goToOverview,
        goBack,
        goToNextStep,
        goToPreviousStep,
        steps,
        asksDate,
        asksVenue,
        stepAfterPlan: adjacentCreateEventStep(steps, 'plan', 1),

        eventTypes,
        selectedEventType,
        onSelectEventType,
        canContinueType: canReachPlan,

        eventPlans,
        modules,
        media,
        selectedCode,
        selectedPlan,
        selectedOption,
        durationPicks: shownDurations,
        onSelectPlan,
        onSelectPlanDuration,
        isPlansLoading: planTiersQuery.isLoading,
        canContinuePlan: Boolean(selectedCode && selectedOption),
        missingProducts: asked.missing,

        title,
        titleError: fieldErrors?.title,
        onTitleChange,
        startAt,
        startAtMin,
        startAtMax,
        scheduleError,
        projectedCoverage,
        onStartAtChange,
        timezone,
        timezoneOptions,
        timezoneError,
        onTimezoneChange,
        locationName,
        locationNameError: fieldErrors?.locationName,
        onLocationNameChange,
        locationAddress,
        locationAddressError: fieldErrors?.locationAddress,
        onLocationAddressChange,
        mapsUrl,
        onMapsUrlChange,
        canSubmitDetails,

        trimmedTitle,
        error,
        startPassed,
        hasDraft: Boolean(createdDraftEventId),
        checkoutCode,
        appliedCheckoutCode,
        checkoutCodePreview,
        checkoutCodeError,
        isCheckingCheckoutCode: previewCreateEventCode.isPending,
        onCheckoutCodeChange,
        applyCheckoutCode,
        clearCheckoutCode,

        requestsImmediateStart: consent.requestsImmediateStart,
        acknowledgesWithdrawalTerms: consent.acknowledgesWithdrawalTerms,
        staleTerms: consent.staleTerms,
        consentSatisfied: consent.consentSatisfied && partnerBranding.satisfied,
        onRequestsImmediateStartChange: consent.handleRequestsImmediateStartChange,
        onAcknowledgesWithdrawalTermsChange: consent.handleAcknowledgesWithdrawalTermsChange,
        partnerBrandingNotice: partnerBranding.notice,
        partnerBrandingAccepted: partnerBranding.accepted,
        onPartnerBrandingChange: partnerBranding.handleChange,

        themeStepAvailable,
        themePresets: themePresets ?? [],
        isThemePresetsLoading: planHasTheme && themePresetsQuery.isLoading,
        themePresetsError: themePresetsQuery.error,
        selectedThemePresetId,
        onSelectThemePreset,
        saveMyDateThemes: { ...saveMyDateThemes, uses: usesSmdThemes },

        gift,

        canDesignFirst,
        designFirst,
        trial: trialView,

        isSubmitPending: createEvent.isPending || updateDraft.isPending || gift.isSaving || isCheckoutPending,
        isEmailVerified,
    };
}
