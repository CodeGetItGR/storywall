'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

import { useAdminPlanTiers, useAdminPlatformEventTypes } from '@/hooks/useAdmin';
import { useProvisionAdminEventMutation } from '@/hooks/useAdminAccounts';
import { useAdminDurationPick } from '@/hooks/useAdminDurationPick';
import { useWelcomeEmailPreview } from '@/hooks/useAdminEmails';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { useAppConfig } from '@/hooks/useAppConfig';
import { useThemePresetsForType } from '@/hooks/useEventTheme';
import { useProvisionGiftAccount } from '@/hooks/useProvisionGiftAccount';
import { useProvisionSchedule } from '@/hooks/useProvisionSchedule';
import { useProvisionVendorSettings } from '@/hooks/useProvisionVendorSettings';
import { eligibleProvisioningPlans, type ProvisionHost } from '@/lib/adminAccountProvisioning';
import { getFieldErrors } from '@/lib/api/errors';
import type { AdminWelcomePreviewRequestDto, EventResponseDto, EventTypeConvention, EventVisibility } from '@/lib/api/types';
import { getCreateEventCatalogEntry, getInitialSessionTitleKey } from '@/lib/createEventCatalog';
import { effectiveThemePresetId } from '@/lib/createEventSteps';
import { datetimeLocalValueToIso, getScheduleDatetimeLocalBounds, isDatetimeLocalBefore } from '@/lib/datetime';
import { planAsksDate, planAsksVenue } from '@/lib/planTiers';
import { getCurrentTimezone, getSupportedTimezones } from '@/lib/timezones';

export type ProvisionEventStep = 'event' | 'review' | 'success';

export type ProvisionEventOptions = {
    // Fixes the event type (the form shows it but can't change it).
    eventType?: EventTypeConvention;
    // Runs after the event is created, before the success step shows.
    onProvisioned?: (event: EventResponseDto) => Promise<unknown>;
    // False hides "Email the host" (e.g. demo events, hosted by the admin's own demo account).
    // It's also hidden when the host has no email address.
    canNotifyHost?: boolean;
};

export function useProvisionEventForm(host: ProvisionHost, options: ProvisionEventOptions = {}) {
    const tCreate = useTranslations('CreateEventPage');
    const t = useTranslations('AdminPage.accounts.provision');
    const toErrorMessage = useApiErrorMessage();
    const eventTypesQuery = useAdminPlatformEventTypes();
    const plansQuery = useAdminPlanTiers('EVENT');
    const provisionEvent = useProvisionAdminEventMutation();
    const { data: appConfig } = useAppConfig();

    const [step, setStep] = useState<ProvisionEventStep>('event');
    const [eventType, setEventType] = useState<EventTypeConvention | ''>(options.eventType ?? '');
    const [planTierCode, setPlanTierCode] = useState('');
    const [title, setTitle] = useState('');
    const [subtitle, setSubtitle] = useState('');
    const [startAt, setStartAt] = useState('');
    const [endAt, setEndAt] = useState('');
    const [timezone, setTimezone] = useState(getCurrentTimezone);
    const [locationName, setLocationName] = useState('');
    const [locationAddress, setLocationAddress] = useState('');
    const [mapsUrl, setMapsUrl] = useState('');
    const [visibility, setVisibility] = useState<EventVisibility>('PRIVATE');
    const [description, setDescription] = useState('');
    const [rsvpDeadline, setRsvpDeadline] = useState('');
    const [themePresetId, setThemePresetId] = useState<string | null>(null);
    // A host without an email address can't be emailed at all.
    const canNotifyHost = (options.canNotifyHost ?? true) && Boolean(host.email);
    const [notifyHostChoice, setNotifyHost] = useState(true);
    const notifyHost = canNotifyHost && notifyHostChoice;

    const eventTypes = useMemo(
        () => (eventTypesQuery.data ?? []).filter((item) => item.isEnabled).toSorted((left, right) => left.sortOrder - right.sortOrder),
        [eventTypesQuery.data],
    );
    const selectedEventType = eventType || eventTypes[0]?.eventTypeKey || '';
    const eligiblePlans = useMemo(() => eligibleProvisioningPlans(plansQuery.data ?? [], selectedEventType), [plansQuery.data, selectedEventType]);
    const selectedPlan = eligiblePlans.find((plan) => plan.code === planTierCode) ?? null;
    // Preselects the plan's shortest duration, which is what the server would pick.
    const duration = useAdminDurationPick(selectedPlan, { preselectShortest: true });
    const vendorSettings = useProvisionVendorSettings(selectedPlan, selectedEventType);
    // Theme and RSVP deadline show only when the plan includes the module; the type is covered too,
    // since a plan can't list a module its type doesn't support.
    const planHasTheme = selectedPlan?.moduleKeys.includes('theme') ?? false;
    const planHasRsvp = selectedPlan?.moduleKeys.includes('rsvp') ?? false;
    const planHasSchedule = selectedPlan?.moduleKeys.includes('schedule') ?? false;
    const planHasGiftAccount = selectedPlan?.moduleKeys.includes('wishlist') ?? false;
    const schedule = useProvisionSchedule(Boolean(getCreateEventCatalogEntry(selectedEventType as EventTypeConvention)?.secondarySessionTitleKey));
    const giftAccount = useProvisionGiftAccount();
    const themePresetsQuery = useThemePresetsForType(planHasTheme ? selectedEventType : null);
    const themePresets = planHasTheme ? themePresetsQuery.data : undefined;
    const isThemeAvailable = planHasTheme && (themePresetsQuery.isLoading || (themePresets?.length ?? 0) > 0);
    const selectedThemePresetId = effectiveThemePresetId(themePresetId, themePresets);
    const selectedThemePreset = themePresets?.find((preset) => preset.id === selectedThemePresetId) ?? null;
    const timezoneOptions = useMemo(() => getSupportedTimezones(), []);
    const isTimezoneValid = timezoneOptions.includes(timezone);
    // The server takes no end without a start.
    const isStartRequired = planAsksDate(selectedPlan) || Boolean(endAt);
    const isVenueRequired = planAsksVenue(selectedPlan);
    const { startAtMin, startAtMax, endAtMin } = getScheduleDatetimeLocalBounds({ startAt, endAt });
    const scheduleError = startAt && isDatetimeLocalBefore(startAt, startAtMin) ? tCreate('validation.startInPast') : null;
    const endAtError = startAt && endAt && !isDatetimeLocalBefore(startAt, endAt) ? tCreate('validation.endBeforeStart') : null;
    const rsvpDeadlineError =
        planHasRsvp && rsvpDeadline && startAt && !isDatetimeLocalBefore(rsvpDeadline, startAt) ? t('rsvpDeadlineAfterStart') : null;
    const timezoneError = timezone && !isTimezoneValid ? tCreate('validation.invalidTimezone') : null;
    const fieldErrors = getFieldErrors(provisionEvent.error) ?? {};
    const canReview = Boolean(
        selectedEventType &&
        selectedPlan &&
        title.trim() &&
        (startAt || !isStartRequired) &&
        isTimezoneValid &&
        !scheduleError &&
        !endAtError &&
        !rsvpDeadlineError &&
        (!planHasGiftAccount || giftAccount.isValid) &&
        (!isVenueRequired || (locationName.trim() && locationAddress.trim())) &&
        vendorSettings.errorKeys.length === 0,
    );

    // The welcome email as provisioning will send it. Built only on the review step, where the
    // fields can't change, so it fetches once rather than on every keystroke.
    const welcomePreviewRequest: AdminWelcomePreviewRequestDto | null =
        step === 'review' && notifyHost && canReview
            ? {
                  hostUserId: host.id,
                  title: title.trim(),
                  startAt: datetimeLocalValueToIso(startAt) ?? undefined,
                  timezone,
                  locationName: locationName.trim() || undefined,
                  locationAddress: locationAddress.trim() || undefined,
              }
            : null;
    const welcomePreviewQuery = useWelcomeEmailPreview(welcomePreviewRequest);

    function fieldError(name: string) {
        return fieldErrors[`event.${name}`] ?? fieldErrors[name];
    }

    function changeEventType(value: EventTypeConvention) {
        setEventType(value);
        setPlanTierCode('');
        provisionEvent.reset();
    }

    async function submit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        provisionEvent.reset();
        if (step === 'event') {
            if (canReview) setStep('review');
            return;
        }
        if (step !== 'review' || !canReview || !selectedEventType || !selectedPlan) return;

        const startAtIso = startAt ? (datetimeLocalValueToIso(startAt) ?? undefined) : undefined;
        if (isStartRequired && !startAtIso) return;
        const endAtIso = endAt ? (datetimeLocalValueToIso(endAt) ?? undefined) : undefined;
        const scheduleItems = planHasSchedule ? schedule.toRequest() : [];
        const giftAccountRequest = planHasGiftAccount ? giftAccount.toRequest() : undefined;
        const rsvpDeadlineIso = planHasRsvp && rsvpDeadline ? (datetimeLocalValueToIso(rsvpDeadline) ?? undefined) : undefined;

        const initialSessionTitleKey = getInitialSessionTitleKey(selectedEventType);
        const initialSessionTitle = tCreate.has(initialSessionTitleKey) ? tCreate(initialSessionTitleKey) : undefined;

        try {
            const created = await provisionEvent.mutateAsync({
                hostUserId: host.id,
                notifyHost,
                event: {
                    title: title.trim(),
                    subtitle: subtitle.trim() || undefined,
                    description: description.trim() || undefined,
                    eventType: selectedEventType,
                    planTierCode: selectedPlan.code,
                    coverageOptionId: duration.optionId || undefined,
                    visibility,
                    startAt: startAtIso,
                    endAt: endAtIso,
                    timezone,
                    locationName: locationName.trim() || undefined,
                    locationAddress: locationAddress.trim() || undefined,
                    mapsUrl: mapsUrl.trim() || undefined,
                    brandingSettings: {},
                    initialSessionTitle,
                    rsvpDeadline: rsvpDeadlineIso,
                    themePresetId: selectedThemePresetId ?? undefined,
                },
                ...(vendorSettings.moduleConfigs.length > 0 ? { moduleConfigs: vendorSettings.moduleConfigs } : {}),
                ...(scheduleItems.length > 0 ? { schedule: scheduleItems } : {}),
                ...(giftAccountRequest ? { giftAccount: giftAccountRequest } : {}),
            });
            // A failure here is the caller's to show; the event itself was created.
            await options.onProvisioned?.(created).catch(() => undefined);
            setStep('success');
        } catch {
            return;
        }
    }

    function provisionAnother() {
        setStep('event');
        setTitle('');
        setSubtitle('');
        setStartAt('');
        setEndAt('');
        setLocationName('');
        setLocationAddress('');
        setMapsUrl('');
        setDescription('');
        setRsvpDeadline('');
        setThemePresetId(null);
        setNotifyHost(true);
        vendorSettings.reset();
        schedule.reset();
        giftAccount.reset();
        provisionEvent.reset();
    }

    return {
        step,
        setStep,
        eventTypes,
        eventTypesQuery,
        isEventTypeFixed: Boolean(options.eventType),
        selectedEventType,
        changeEventType,
        eligiblePlans,
        plansQuery,
        selectedPlan,
        planTierCode,
        setPlanTierCode,
        duration,
        vendorSettings,
        title,
        setTitle,
        subtitle,
        setSubtitle,
        startAt,
        setStartAt,
        isStartRequired,
        endAt,
        setEndAt,
        endAtError,
        planHasSchedule,
        schedule,
        planHasGiftAccount,
        giftAccount,
        timezone,
        setTimezone,
        timezoneOptions,
        timezoneError,
        isVenueRequired,
        locationName,
        setLocationName,
        locationAddress,
        setLocationAddress,
        mapsUrl,
        setMapsUrl,
        visibility,
        setVisibility,
        description,
        setDescription,
        descriptionMaxLength: appConfig?.contentLimits.eventDescriptionMaxLength ?? 2000,
        planHasRsvp,
        rsvpDeadline,
        setRsvpDeadline,
        rsvpDeadlineError,
        isThemeAvailable,
        themePresets: themePresets ?? [],
        themePresetsQuery,
        selectedThemePresetId,
        selectedThemePreset,
        setThemePresetId,
        startAtMin,
        startAtMax,
        endAtMin,
        subtitleMaxLength: appConfig?.contentLimits.eventSubtitleMaxLength,
        scheduleError,
        fieldErrors,
        fieldError,
        canReview,
        submit,
        result: provisionEvent.data ?? null,
        isPending: provisionEvent.isPending,
        error: provisionEvent.error ? toErrorMessage(provisionEvent.error, t('error')) : null,
        provisionAnother,
        canNotifyHost,
        notifyHost,
        setNotifyHost,
        // keepPreviousData would otherwise keep showing the last email once there is no request.
        welcomePreview: welcomePreviewRequest ? (welcomePreviewQuery.data ?? null) : null,
        isWelcomePreviewLoading: welcomePreviewRequest !== null && welcomePreviewQuery.isFetching,
        welcomePreviewError: welcomePreviewRequest && welcomePreviewQuery.error ? toErrorMessage(welcomePreviewQuery.error) : null,
        // What the success step reports: the choice that was submitted.
        hostEmailed: Boolean(provisionEvent.data) && notifyHost,
    };
}

export type ProvisionEventForm = ReturnType<typeof useProvisionEventForm>;
