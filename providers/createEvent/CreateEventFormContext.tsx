'use client';

import type React from 'react';
import { createContext, useContext } from 'react';

import type { CreateEventGift } from '@/hooks/useCreateEventGift';
import type { WizardSaveMyDateThemes } from '@/hooks/useWizardSaveMyDateThemes';
import type {
    AppEventTypeResponseDto,
    AppMediaConfigDto,
    CollaborationCodePreviewResponseDto,
    CoverageOptionResponseDto,
    EventTypeConvention,
    PartnerBrandingNoticeDto,
    PlanTierResponseDto,
    PlatformModuleResponseDto,
    ProjectedCoverageDto,
    ThemePresetDto,
} from '@/lib/api/types';
import type { SingleProduct } from '@/lib/site/combinations';
import type { CreateEventTrialView } from '@/providers/createEvent/CreateEventTrialContext';

export type CreateEventStep = 'type' | 'plan' | 'details' | 'theme' | 'account' | 'overview';

export interface CreateEventFormValue {
    formId: string;
    step: CreateEventStep;
    handleSubmit: (event: React.SubmitEvent<HTMLFormElement>) => void;
    goToStep: (step: CreateEventStep) => void;
    goToType: () => void;
    goToPlan: () => void;
    goToDetails: () => void;
    goToTheme: () => void;
    goToOverview: () => void;
    // Back one step (the wizard's top-left button). One history entry back when the wizard pushed it.
    goBack: () => void;
    // On to the next step shown (details → theme → account → review).
    goToNextStep: () => void;
    // The old page's footer Back: the step before this one among the steps shown.
    goToPreviousStep: () => void;
    // The steps shown for the current type and plan (details unless the plan asks for nothing there, the theme
    // step only when there is one to pick).
    steps: CreateEventStep[];
    // The plan asks for the date. When it doesn't, the old page asks for the title and gift on the overview step.
    asksDate: boolean;
    // The plan asks for the place too: only one with posts does.
    asksVenue: boolean;
    // The step the plan step continues to.
    stepAfterPlan: CreateEventStep;

    // Type step
    eventTypes: AppEventTypeResponseDto[];
    selectedEventType: EventTypeConvention;
    onSelectEventType: (type: EventTypeConvention) => void;
    canContinueType: boolean;

    // Plan step
    eventPlans: PlanTierResponseDto[];
    modules: PlatformModuleResponseDto[];
    media: AppMediaConfigDto | null;
    selectedCode: string;
    selectedPlan: PlanTierResponseDto | undefined;
    // The selected plan's picked duration (its shortest until one is picked).
    selectedOption: CoverageOptionResponseDto | null;
    // The duration picked on each plan card, keyed by plan code.
    durationPicks: Record<string, string>;
    onSelectPlan: (code: string) => void;
    onSelectPlanDuration: (code: string, optionId: string) => void;
    isPlansLoading: boolean;
    canContinuePlan: boolean;
    // What was asked for and isn't sold for this event type.
    missingProducts: readonly SingleProduct[];

    // Details step
    title: string;
    titleError?: string;
    onTitleChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    startAt: string;
    startAtMin: string;
    startAtMax?: string;
    scheduleError: string | null;
    // Client-side estimate from /api/config — the server pins the real window at activation.
    projectedCoverage: ProjectedCoverageDto | null;
    onStartAtChange: (value: string) => void;
    timezone: string;
    timezoneOptions: string[];
    timezoneError: string | null;
    onTimezoneChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    locationName: string;
    locationNameError?: string;
    onLocationNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    locationAddress: string;
    locationAddressError?: string;
    onLocationAddressChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    mapsUrl: string;
    onMapsUrlChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    canSubmitDetails: boolean;
    // Theme step: shown when the plan lists `theme` and the type has presets.
    themeStepAvailable: boolean;
    themePresets: ThemePresetDto[];
    isThemePresetsLoading: boolean;
    themePresetsError: unknown;
    // Null for "No theme".
    selectedThemePresetId: string | null;
    onSelectThemePreset: (presetId: string | null) => void;
    // The wizard's Save my date themes (KAN-345), used instead of the wall presets when `uses`.
    saveMyDateThemes: WizardSaveMyDateThemes & { uses: boolean };

    // "Buy as a gift", on plans that can be given.
    gift: CreateEventGift;

    // Overview step
    trimmedTitle: string;
    error: string | null;
    // The draft's start date has passed (3035): send the host back to details.
    startPassed: boolean;
    hasDraft: boolean;
    checkoutCode: string;
    appliedCheckoutCode: string | null;
    checkoutCodePreview: CollaborationCodePreviewResponseDto | null;
    checkoutCodeError: string | null;
    isCheckingCheckoutCode: boolean;
    onCheckoutCodeChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    applyCheckoutCode: () => Promise<void>;
    clearCheckoutCode: () => void;

    // Withdrawal consent and partner credit (both required to submit)
    requestsImmediateStart: boolean;
    acknowledgesWithdrawalTerms: boolean;
    staleTerms: boolean;
    consentSatisfied: boolean;
    onRequestsImmediateStartChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    onAcknowledgesWithdrawalTermsChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
    partnerBrandingNotice: PartnerBrandingNoticeDto | null;
    partnerBrandingAccepted: boolean;
    onPartnerBrandingChange: (event: React.ChangeEvent<HTMLInputElement>) => void;

    // Creates the event unpaid and opens its invitation. Offered on a product with the invitation, never for a gift.
    canDesignFirst: boolean;
    designFirst: () => Promise<void>;
    // Publishing a design made before there was an event; null in an ordinary run.
    trial: CreateEventTrialView | null;

    isSubmitPending: boolean;
    isEmailVerified: boolean;
}

export const CreateEventFormContext = createContext<CreateEventFormValue | null>(null);

export function useCreateEventForm(): CreateEventFormValue {
    const context = useContext(CreateEventFormContext);
    if (!context) {
        throw new Error('useCreateEventForm must be used within a CreateEventFormProvider');
    }
    return context;
}
