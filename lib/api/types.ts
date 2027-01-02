// Domain DTOs transcribed from event_social_media/docs/frontend-integration-guide.md.
// Route casing/paths live in lib/api/endpoints.ts, not here.

import type { Locale } from '@/i18n/config';
import type { InvitationEventData } from '@/lib/invitation/eventLinks';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';

export type EventRole = 'HOST' | 'ATTENDEE';
export type EventVisibility = 'PUBLIC' | 'PRIVATE';
export type AttendanceStatus = 'ATTENDING' | 'DECLINED';
export type RsvpReportType = 'STATISTICS' | 'FULL_LIST' | 'ATTENDING_ONLY' | 'WITH_CHILDREN';
export type AuthProvider = 'LOCAL' | 'OAUTH' | 'INVITE';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';
// MARKETING: a USER who also works the console's marketing group and partner outreach. Never money or users.
export type PlatformRole = 'USER' | 'ADMIN' | 'MARKETING' | 'GUEST';

// eventType is now a closed set on the backend (EventTypeKey), validated on
// POST /api/events against this exact union — an unknown value 400s with
// INVALID_EVENT_TYPE. Not every key is necessarily offered right now: which
// ones are currently enabled comes from GET /api/config's eventTypeKeys, not
// this type — build pickers from that, not from this union directly.
export type EventTypeConvention =
    'WEDDING' | 'BAPTISM' | 'SOCIAL_EVENT' | 'BIRTHDAY' | 'PRIVATE_PARTY' | 'GENDER_REVEAL' | 'BABY_SHOWER' | 'REUNION' | 'GRADUATION';
// Post.type / Reaction.reactionType are free strings server-side.
// moduleKey is now a closed set on the backend and should match the config payload.
export const EVENT_MODULE_KEYS = [
    'posts',
    'rsvp',
    'playlist',
    'stories',
    'gallery',
    'wishlist',
    'wishbook',
    'co_hosts',
    'schedule',
    'member_roles',
    'theme',
    'he_or_she',
    'quiz_polls',
    'vendors',
    'qr_cards',
    'save_my_date',
] as const;
// Use this (not the raw `ModuleKey` wire type below) whenever code branches on
// a specific module — it's a closed set and catches typos at compile time.
// `ModuleKey` stays a plain string because the admin module/plan-tier registry
// endpoints (PlatformModuleResponseDto, PlanTierResponseDto.moduleKeys, etc.)
// deal in an open, admin-defined registry rather than this known guest-facing set.
export type ModuleKeyConvention = (typeof EVENT_MODULE_KEYS)[number];
// Post.type is enforced server-side against this exact set (DB CHECK constraint
// + matching DTO validation) — not a free-string convention like the others.
// SNEAK_PEEK is made only through the vendor's sneak-peek endpoint, never POST /api/posts.
export type PostType = 'TEXT' | 'MEDIA' | 'ANNOUNCEMENT' | 'PLAYLIST' | 'SNEAK_PEEK';
export type MediaTypeConvention = 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
// Each context needs its own module: GALLERY → gallery, STORY → stories,
// POST → posts (plan-owned-modules-fe-integration.md §4).
// COVER needs no module and works on a DRAFT, but only a host may send it.
export type MediaUploadContext = 'GALLERY' | 'STORY' | 'POST' | 'COVER' | 'PRO';
export type MediaStatus = 'PROCESSING' | 'READY' | 'FAILED';
export type MediaArchiveVariant = 'DISPLAY' | 'ORIGINAL';
export type PlanScope = 'ACCOUNT' | 'EVENT';
export type BillingPeriod = 'MONTHLY' | 'YEARLY' | 'ONE_TIME';
export type EventStatus = 'DRAFT' | 'ACTIVE';
// Plan codes are admin-configurable at runtime. Known codes such as FREE,
// PLUS, and PRO are conventions, not an exhaustive client-side union.
export type PlanTierCode = string;
export type ModuleKey = string;

// --- §2 Errors ---

// --- Β§1 App config ---

export interface AppMediaConfigDto {
    maxFileSizeBytes: number;
    maxRequestSizeBytes: number;
    maxImageBytes: number;
    maxVideoBytes: number;
    maxStoryVideoBytes: number;
    maxStoryVideoDurationSeconds: number;
    maxBatchUploadFiles: number;
    maxBatchStoryItems: number;
    maxMediaPerPost: number;
    maxArchiveSelectedItems: number;
    maxArchivePartBytes: number;
    presignedUrlTtlMinutes: number;
    publicHost: string | null;
    // Estimation assumptions for "how many photos/videos does this storage
    // quota hold" — NOT upload-time validation limits. Admin-tunable. See
    // app-config-fe-integration.md "media.estimateAvgImageBytes...".
    estimateAvgImageBytes: number;
    estimateAvgVideoBytes: number;
    estimateImageRatio: number; // fraction 0-1
    // Added 2026-09-27. For file inputs' `accept`; the server checks the bytes.
    acceptedMimeTypes: string[];
    acceptedProfilePictureMimeTypes: string[];
    maxImagePixels: number; // width x height; 3016 past it
    // Added 2026-10-13. Long edge (px) the server downscales every image to; photos are shrunk to it before upload.
    maxImageDimension: number;
    defaultStoryLifetimeHours: number;
}

export type PaidServiceKind = 'STORAGE_PACK' | 'RECURRING_ADDON' | 'MODULE_UNLOCK';

export interface PaidServiceResponseDto {
    id: string;
    code: string;
    kind: PaidServiceKind;
    name: string;
    description: string | null;
    sortOrder: number;
    isAssignable: boolean;
    isPublic: boolean;
    priceAmountMinor: number;
    priceCurrency: string;
    billingPeriod: BillingPeriod;
    grantsStorageBytes: number | null;
    grantsModuleKey: string | null;
    planTierIds: string[];
}

export interface PaidServiceRequestDto {
    code: string;
    kind: PaidServiceKind;
    name: string;
    description?: string | null;
    sortOrder: number;
    isAssignable: boolean;
    isPublic: boolean;
    priceAmountMinor: number;
    priceCurrency: string;
    billingPeriod: BillingPeriod;
    grantsStorageBytes?: number | null;
    grantsModuleKey?: string | null;
    planTierIds?: string[];
}

export type PaidServicePatchDto = Partial<Omit<PaidServiceRequestDto, 'code' | 'kind'>>;

export interface PlanTierResponseDto {
    id: string;
    code: PlanTierCode;
    scope: PlanScope;
    name: string;
    description: string | null;
    sortOrder: number;
    isDefault: boolean;
    isAssignable: boolean;
    isPublic: boolean;
    // Added 2026-09-27: whether the plan can be bought as a gift. Also needs co_hosts in moduleKeys.
    isGiftable: boolean;
    storageBytes: number | null;
    maxMembers: number | null;
    // ACCOUNT scope only. Always null on an EVENT plan, whose prices are its
    // initialOptions (coverage-options-and-extensions-fe-integration.md §1).
    priceAmountMinor: number | null;
    // Also the currency of every coverage option.
    priceCurrency: string | null;
    billingPeriod: BillingPeriod | null;
    // Up to two decimals since V156 (e.g. 12.5). A duration's promoPriceAmountMinor replaces it for that duration.
    discountPercent: number | null;
    discountLabel: string | null;
    // The promotion window, for the percent and every duration's promo price alike. null = open bound.
    discountStartsAt: string | null;
    discountEndsAt: string | null;
    // The live discount campaign (never an upcoming one), on public responses only. The browser checks the
    // dates itself, because the catalog is cached. Always compared with the plan's own promotion.
    campaignDiscountPercent?: number | null;
    campaignDiscountLabel?: string | null;
    campaignDiscountStartsAt?: string | null;
    campaignDiscountEndsAt?: string | null;
    moduleKeys: ModuleKey[];
    // MODULE_UNLOCK upsells for this plan, server-cross-referenced. Only null
    // from the admin catalog endpoints (GET /api/admin/plan-tiers, .../{id}),
    // which don't compute it — never null from /api/config or /api/plan-tiers.
    paidModules: PaidServiceResponseDto[] | null;
    // The plan's config per module, keyed by module key: schedule.maxSections,
    // co_hosts.maxCoHosts, gallery.qrUploadEnabled. An absent count key means
    // unlimited. `{}` for ACCOUNT plans, null from the admin endpoints. See
    // app-config-fe-integration.md §"Per-plan module config and the co-host cap".
    moduleConfigs: Record<string, Record<string, unknown>> | null;
    // What a plan made from a price table is sold as (lib/site/products.ts); its size is maxMembers. Null on a plan made
    // by hand, absent from an older server.
    product?: string | null;
    // The one event type this EVENT-scope plan may be bought for; always null
    // for ACCOUNT-scope plans. Immutable after creation — replaces the old
    // many-to-many `eventTypeKeys` restriction set. See
    // plan-tiers-by-event-type-fe-integration.md §2.
    eventTypeKey: EventTypeConvention | null;
    // Set only by the admin "duplicate" action — plans sharing a key were
    // created together from the same source plan ("the same offer" across
    // event types). Null for a plan never duplicated or duplicated from. See
    // plan-tiers-by-event-type-fe-integration.md §3.
    sharedGroupKey: string | null;
    // The durations this EVENT plan is sold at, in display order. Public
    // responses list live ones only; admin responses include retired ones
    // (active: false). Empty = not on sale. Always empty on ACCOUNT scope.
    initialOptions: CoverageOptionResponseDto[];
    // Coverage bought after activation, created on the admin Paid services page.
    extensionOptions: CoverageOptionResponseDto[];
    // What buying the plan asks of the event (event-capabilities-fe-integration.md §2). null on ACCOUNT plans.
    requirements: PlanRequirementsDto | null;
    // Admin answers only: what is wrong with a plan on sale. Missing or empty when nothing is.
    problems?: PlanProblemDto[] | null;
    // Admin answers only: how many paid events are on the plan.
    paidEventCount?: number | null;
}

export type PlanProblemCode = 'NEEDS_POSTS' | 'NEEDS_POSTS_OR_INVITATION' | 'NOTHING_TO_OPEN' | 'PRICE_TOO_LOW' | 'NO_DURATION';

// One thing that keeps a plan off sale.
export interface PlanProblemDto {
    code: PlanProblemCode;
    // The modules guests can't use. Filled for the two NEEDS_ codes only.
    moduleKeys: ModuleKey[];
    // The length whose price is too low. Filled for PRICE_TOO_LOW only.
    kind: CoverageOptionKind | null;
    months: number | null;
    minimumAmountMinor: number | null;
    currency: string | null;
}

// All three true when the plan includes posts. Without posts, needsSchedule is true only with the invitation; the
// other two are false.
export interface PlanRequirementsDto {
    takesGuests: boolean;
    needsSchedule: boolean;
    needsVenue: boolean;
}

export type CoverageOptionKind = 'INITIAL' | 'EXTENSION';

// One duration an EVENT plan is sold at. See
// coverage-options-and-extensions-fe-integration.md.
export interface CoverageOptionResponseDto {
    id: string; // what every coverageOptionId field takes
    kind: CoverageOptionKind;
    months: number; // 1–120
    priceAmountMinor: number; // in the plan's priceCurrency, before any promotion or code
    // What it costs while the plan's promotion window is open, in place of the plan's percent. INITIAL only; null if none.
    promoPriceAmountMinor: number | null;
    sortOrder: number;
    active: boolean; // always true outside the admin endpoints
}

export interface PlatformModuleResponseDto {
    id: string;
    moduleKey: ModuleKey;
    name: string;
    description: string | null;
    isEnabled: boolean;
    sortOrder: number;
}

export interface ReactionTypeResponseDto {
    id: string;
    eventTypeKey: EventTypeConvention;
    code: string;
    name: string;
    emoji: string;
    sortOrder: number;
    isAssignable: boolean;
}

export interface ReactionTypeRequestDto {
    eventTypeKey: EventTypeConvention;
    code: string;
    name: string;
    emoji: string;
    sortOrder: number;
    isAssignable: boolean;
}

export type ReactionTypePatchDto = Partial<Omit<ReactionTypeRequestDto, 'eventTypeKey' | 'code'>>;

// Every localized field from the backend is a locale map, not a fixed
// {en, el}-only shape — read whichever key matches the active locale rather
// than destructuring exactly two keys. See event-type-voice-pack-fe-integration.md.
export type LocalizedText = Record<string, string>;

// GET /api/config → landingCategories. Visible only, display order; eventTypeKeys are enabled types in event-type order.
export interface AppLandingCategoryDto {
    id: string;
    name: LocalizedText;
    description: LocalizedText;
    isDefault: boolean;
    eventTypeKeys: EventTypeConvention[];
}

export type AppReviewRole = 'HOST' | 'GUEST';
export type AppReviewStatus = 'PENDING' | 'APPROVED' | 'HIDDEN';

// GET /api/events/{id}/guest-offer → 200 with this, or 204 (null) when the card does not show.
// code and endsAt stay null until the guest claims; discountPercent is then the code's own.
export interface GuestOfferDto {
    discountPercent: number;
    code: string | null;
    endsAt: string | null;
}

// GET/PUT /api/admin/guest-offer.
export interface GuestOfferSettingsDto {
    enabled: boolean;
    discountPercent: number;
    validityMonths: number;
}

// POST /api/events/{id}/guest-offer/activity. Counted once per person per day.
export type GuestOfferAction = 'SEEN' | 'DISCOVER' | 'COPY';

// GET /api/admin/guest-offer/stats?days=. People, each counted once; used = codes paid for at checkout.
export interface GuestOfferStatsDto {
    seen: number;
    discovered: number;
    claimed: number;
    copied: number;
    closed: number;
    used: number;
}

// GET /api/me/review-prompt → 200 with this, or 204 (null) when there is nothing to ask.
export interface AppReviewPromptDto {
    eventId: string;
    eventTitle: string;
    eventType: EventTypeConvention;
    role: AppReviewRole;
}

// POST /api/me/reviews. The server drops publicConsent unless stars >= 4 and a comment is sent.
export interface AppReviewRequestDto {
    eventId: string;
    stars: number;
    comment: string | null;
    publicConsent: boolean;
}

// GET/PATCH /api/admin/app-reviews. Ratings only, never dismissals.
export interface AdminAppReviewDto {
    id: string;
    stars: number;
    comment: string | null;
    role: AppReviewRole;
    eventType: EventTypeConvention;
    eventId: string;
    userId: string;
    firstName: string;
    locale: string;
    publicConsent: boolean;
    status: AppReviewStatus;
    featured: boolean;
    createdAt: string;
}

export interface AdminAppReviewPatchDto {
    status?: AppReviewStatus;
    featured?: boolean;
}

// GET /api/config → landingReviews. Featured, newest first; the page keeps its own locale's.
export interface AppLandingReviewDto {
    id: string;
    stars: number;
    comment: string;
    firstName: string;
    role: AppReviewRole;
    eventType: EventTypeConvention;
    locale: string;
}

// /api/admin/landing-categories (ADMIN). Hidden categories and disabled types included.
export interface AdminLandingCategoryDto {
    id: string;
    name: LocalizedText;
    description: LocalizedText;
    sortOrder: number;
    isVisible: boolean;
    isDefault: boolean;
    eventTypeKeys: EventTypeConvention[];
}

export interface AdminLandingCategoryCreateDto {
    name: LocalizedText;
    description?: LocalizedText;
    sortOrder?: number;
    isVisible?: boolean;
    isDefault?: boolean;
}

export type AdminLandingCategoryPatchDto = Partial<AdminLandingCategoryCreateDto>;

export interface AdminLandingCategoryEventTypesDto {
    eventTypeKeys: EventTypeConvention[];
    moveFromOtherCategory?: boolean;
}

// Site notices (spec 2026-10-22-site-notices-design). Both locales travel; the client picks one.
export type SiteNoticeTone = 'INFO' | 'OFFER' | 'WARNING' | 'CRITICAL';
export type SiteNoticeArea = 'EVERYWHERE' | 'PUBLIC' | 'HOST' | 'GUEST' | 'ADMIN';
export type SiteNoticeStatus = 'LIVE' | 'SCHEDULED' | 'ENDED' | 'OFF';

// The live campaign. The app's own route sends it bare, or null without one.
export interface DiscountCampaignLiveDto {
    id: string;
    percent: number;
    startsAt: string;
    endsAt: string;
}

// GET /api/public/discount-campaign: always 200, campaign null without a live one.
export interface DiscountCampaignLiveResponseDto {
    campaign: DiscountCampaignLiveDto | null;
}

export interface SiteNoticeLiveDto {
    id: string;
    version: number;
    tone: SiteNoticeTone;
    message: LocalizedText;
    linkUrl: string | null;
    linkLabel: LocalizedText;
    areas: SiteNoticeArea[];
    dismissible: boolean;
    startsAt: string | null;
    createdAt: string;
}

export interface AdminSiteNoticeDto extends SiteNoticeLiveDto {
    endsAt: string | null;
    active: boolean;
    status: SiteNoticeStatus;
    updatedAt: string;
}

export interface AdminSiteNoticeRequestDto {
    tone: SiteNoticeTone;
    message: LocalizedText;
    linkUrl: string | null;
    linkLabel: LocalizedText | null;
    areas: SiteNoticeArea[];
    dismissible: boolean;
    startsAt: string | null;
    endsAt: string | null;
    active: boolean;
}

/** GET /api/admin/devices: the calling admin's paired phones. pushEnabled: the phone sent a Firebase token. */
export interface AdminDeviceDto {
    id: string;
    name: string;
    createdAt: string;
    lastSeenAt: string | null;
    pushEnabled: boolean;
}

/** POST /api/admin/devices: the only response that carries the key. */
export interface AdminDeviceCreatedDto {
    device: AdminDeviceDto;
    key: string;
}

export type EventTypeAccentToken = 'rose' | 'sky' | 'amber';

export interface AppEventTypeResponseDto {
    id: string;
    eventTypeKey: EventTypeConvention;
    icon: string;
    accentToken: EventTypeAccentToken;
    isEnabled: boolean;
    sortOrder: number;
    // Admin-uploaded card image for the create-event picker; null → no uploaded image.
    imageUrl: string | null;
    // GET /api/demo/{eventTypeKey} would answer 200 right now (app-config-fe-integration.md, 2026-10-02).
    hasDemo: boolean;
    // The sections the type's invitation can have, by their names in lib/invitation/sections. Missing on a server from
    // before the choice existed: lib/feedAddList has what each type offered then.
    invitationSections?: string[];
}

export interface EventTypeVoicePack {
    titlePlaceholder: LocalizedText;
    locationPlaceholder: LocalizedText;
    joinSubtitle: LocalizedText;
    joinDisclaimer: LocalizedText;
    inviteHeadline: LocalizedText;
    rsvpMessageLabel: LocalizedText;
    rsvpAttendingConfirmation: LocalizedText;
    toolsSubtitle: LocalizedText;
}

// An admin's per-event-type wording for one module. Each field null = use the
// default. Both locales are always present when set.
// See module-names-per-event-type-fe-integration.md.
export interface AppModuleCopyDto {
    name: LocalizedText | null;
    description: LocalizedText | null;
    cardLabel: LocalizedText | null; // the module's line on plan cards; null = the resolved name
}

export interface AppEventTypeTranslationDto {
    name: LocalizedText;
    tagline: LocalizedText;
    voice: EventTypeVoicePack;
    // Keyed by moduleKey; only modules with at least one override. Always present.
    modules: Record<string, AppModuleCopyDto>;
}

export interface AppTranslationsDto {
    eventTypes: Record<string, AppEventTypeTranslationDto>;
}

export interface PlatformEventTypeResponseDto {
    id: string;
    eventTypeKey: EventTypeConvention;
    name: LocalizedText;
    tagline: LocalizedText;
    icon: string;
    accentToken: EventTypeAccentToken;
    voice: EventTypeVoicePack;
    isEnabled: boolean;
    sortOrder: number;
    imageUrl: string | null;
    invitationSections?: string[];
}

export interface AppRsvpConfigDto {
    minAdults: number;
    maxAdults: number;
    minChildren: number;
    maxChildren: number;
}

// Coverage-window constants — event-coverage-window-fe-integration.md. Added 2026-09-21.
// Constants only; a given event's dates come from the event itself.
export interface AppCoverageConfigDto {
    // Coverage that must remain after startAt; the latest start is coverage end minus this (3032 past it).
    minDaysAfterStart: number;
    // endAt the server fills when a request omits it.
    defaultEventDurationHours: number;
}

// Automated right-of-withdrawal settings — billing-fe-guide.md §9. Added 2026-09-18.
export interface AppWithdrawalConfigDto {
    // Pass back verbatim as ActivationCheckoutRequestDto/UpgradeCheckoutRequestDto's
    // termsVersion; a stale value is a 400 WITHDRAWAL_TERMS_VERSION_STALE.
    termsVersion: string;
    // Statutory withdrawal window, days after payment.
    windowDays: number;
    // How long a HELD withdrawal waits for an admin before it is released automatically.
    holdDays: number;
}

export interface AppContentLimitsDto {
    postContentMaxLength: number;
    commentContentMaxLength: number;
    storyCaptionMaxLength: number;
    wishbookMessageMaxLength: number;
    playlistSuggestionCommentMaxLength: number;
    rsvpNotesMaxLength: number;
    eventDescriptionMaxLength: number;
    eventSessionDescriptionMaxLength: number;
    moderationReasonMaxLength: number;
    reportDescriptionMaxLength: number;
    reportResolutionNotesMaxLength: number;
    catalogDescriptionMaxLength: number;
    // Added 2026-09-27: short-field bounds. See app-config-fe-integration.md.
    eventTitleMaxLength: number;
    eventSubtitleMaxLength: number;
    eventSessionTitleMaxLength: number;
    locationNameMaxLength: number;
    locationAddressMaxLength: number;
    urlMaxLength: number;
    memberDisplayNameMaxLength: number;
    memberNicknameMaxLength: number;
    memberRelationshipRoleMaxLength: number;
    memberCustomRelationshipRoleMaxLength: number;
    personNameMaxLength: number;
    emailMaxLength: number;
    passwordMinLength: number;
    passwordMaxLength: number;
    qrLabelMaxLength: number;
    giftAccountHolderMaxLength: number;
    giftBankNameMaxLength: number;
    giftNoteMaxLength: number;
    rsvpPhoneMaxLength: number;
    wishbookGuestNameMaxLength: number;
    playlistTitleMaxLength: number;
    playlistArtistMaxLength: number;
    withdrawalReasonMaxLength: number;
    businessLegalNameMaxLength: number;
    businessVatNumberMaxLength: number;
    businessAddressLineMaxLength: number;
    businessCityMaxLength: number;
    businessPostalCodeMaxLength: number;
}

export interface AppRateLimitConfigDto {
    name: string;
    limit: number;
    windowSeconds: number;
}

// EVENT is never reported: it is the target of a decision an admin takes on a whole event directly.
export type ReportTargetType = 'POST' | 'COMMENT' | 'MEMBER' | 'STORY' | 'MEDIA' | 'WISHBOOK_ENTRY' | 'PLAYLIST_SUGGESTION' | 'EVENT';
export type ReportReason = 'SPAM' | 'HARASSMENT' | 'INAPPROPRIATE_CONTENT' | 'IMPERSONATION' | 'ILLEGAL_CONTENT' | 'COPYRIGHT' | 'OTHER';

// member-roles-fe-integration.md §5.1 and §9. One role in an event type's
// admin-managed catalog. Retired roles stay listed because members may hold them.
export interface MemberRoleCatalogDto {
    id: string;
    eventTypeKey: string;
    roleKey: string;
    label: { en: string; el: string };
    emoji: string | null;
    maxHolders: number | null;
    sortOrder: number;
    // Only a host or co-host may give it; guests don't get it in their options (§1.1).
    hostOnly: boolean;
    retired: boolean;
    // Heading of this role's section in the wishbook book (2026-10-06); null = the book uses `label`.
    sectionLabel: { en: string; el: string } | null;
}

// POST /api/admin/member-roles. The server builds roleKey from label.en; it and
// eventTypeKey can't change later.
export interface MemberRoleCatalogRequestDto {
    eventTypeKey: string;
    label: { en: string; el: string };
    sectionLabel?: { en: string; el: string };
    emoji?: string | null;
    maxHolders?: number | null;
    sortOrder: number;
    hostOnly?: boolean;
}

// /api/admin/blocked-terms (member-roles-fe-integration.md §10). Extra terms on
// top of the built-in English and Greek lists; every term applies to every language.
export interface BlockedTermDto {
    id: string;
    term: string;
    createdAt: string;
}

export interface BlockedTermRequestDto {
    term: string; // max 60
}

// PATCH /api/admin/member-roles/{id}. Omitted fields stay as they are;
// emoji "" clears it; clearMaxHolders wins over maxHolders.
export interface MemberRoleCatalogPatchDto {
    label?: { en: string; el: string };
    sectionLabel?: { en: string; el: string };
    clearSectionLabel?: boolean;
    emoji?: string;
    maxHolders?: number;
    clearMaxHolders?: boolean;
    sortOrder?: number;
    hostOnly?: boolean;
}

// GET /api/events/{eventId}/member-roles (member-roles-fe-integration.md §2.1).
export interface MemberRoleOptionDto {
    roleKey: string;
    label: { en: string; el: string };
    emoji: string | null;
    maxHolders: number | null;
    holders: number;
    available: boolean;
}

export interface MemberRoleOptionsDto {
    allowCustom: boolean;
    // The caller's own custom text is locked.
    customLocked: boolean;
    roles: MemberRoleOptionDto[];
}

// PUT /api/event-members/{id}/role: exactly one field.
export type MemberRoleRequestDto = { roleKey: string; customRole?: never } | { customRole: string; roleKey?: never };

// GET /api/inviart/collections and the admin list: the INVIART collection an occasion shows.
export interface InviartCollectionDto {
    eventType: EventTypeConvention;
    collectionHandle: string;
}

// GET /api/config → contentTranslation (content-translation-fe-integration.md). `available` false means hide
// every Translate button: switched off, or this month's budget is down to its margin.
export interface AppContentTranslationConfigDto {
    available: boolean;
    // Target languages the API accepts.
    languages: string[];
}

// GET /api/posts/{id}/translation?lang= and GET /api/comments/{id}/translation?lang=.
export interface ContentTranslationDto {
    text: string;
    sourceLanguage: string | null;
    targetLanguage: string;
    // GET /api/config's contentTranslation.available as of this answer.
    available: boolean;
}

export interface AppConfigResponseDto {
    featureFlags: PlatformFeatureFlagResponseDto[];
    media: AppMediaConfigDto;
    pagination: { defaultPageSize: number; maxPageSize: number };
    planTiers: PlanTierResponseDto[];
    paidServices: PaidServiceResponseDto[];
    eventModuleKeys: ModuleKey[];
    modules: PlatformModuleResponseDto[];
    eventTypes: AppEventTypeResponseDto[];
    eventTypeKeys: EventTypeConvention[];
    translations: AppTranslationsDto;
    rsvp: AppRsvpConfigDto;
    withdrawal: AppWithdrawalConfigDto;
    coverage: AppCoverageConfigDto;
    contentLimits: AppContentLimitsDto;
    contentTranslation: AppContentTranslationConfigDto;
    reactionTypesByEventType: Record<string, ReactionTypeResponseDto[]>;
    memberRolesByEventType: Record<string, MemberRoleCatalogDto[]>;
    landingCategories: AppLandingCategoryDto[];
    landingReviews: AppLandingReviewDto[];
    rateLimits: AppRateLimitConfigDto[];
    reportTargetTypes: ReportTargetType[];
    reportReasons: ReportReason[];
    newsletter: AppNewsletterConfigDto;
    eventDeletion: AppEventDeletionConfigDto;
    betaFeedback: AppBetaFeedbackConfigDto;
    errorTracking: AppErrorTrackingConfigDto;
    // Null or missing on a server from before 2026-12-29.
    company?: AppCompanyDto | null;
}

// GET /api/config → company: who runs the site, for the public footer. A value nobody has filled in is null.
export interface AppCompanyDto {
    name: string | null;
    supportEmail: string | null;
    vatNumber: string | null;
    gemiNumber: string | null;
}

// Bug reports (beta-feedback-fe-integration.md). While `enabled` is false
// POST /api/bug-reports answers 409 / 5100.
export interface AppBetaFeedbackConfigDto {
    enabled: boolean;
    screenshotMaxBytes: number;
    screenshotMimeTypes: string[];
}

// Crash capture (error-tracking-fe-integration.md). While `enabled` is false
// POST /api/error-events/client answers 409 / 5174.
export interface AppErrorTrackingConfigDto {
    enabled: boolean;
}

// GET /api/config → newsletter (newsletter-fe-integration §6). Describes the
// offer made to whoever subscribes next — an existing reward keeps its own terms.
// The emailed code that confirms deleting an event. Added 2026-09-27.
export interface AppEventDeletionConfigDto {
    codeDigits: number;
    codeValidMinutes: number;
    maxCodeAttempts: number;
}

export interface AppNewsletterConfigDto {
    enabled: boolean;
    discountPercent: number;
    rewardValidityMonths: number;
}

// --- Β§2 Errors ---

export interface ProblemDetail {
    type: string;
    title: string;
    status: number;
    detail: string;
    instance: string;
    // number for GlobalExceptionHandler errors; string ("AUTHENTICATION_REQUIRED" |
    // "ACCESS_DENIED") for the two auth-entrypoint special cases.
    errorCode: number | string;
    errorKey: string;
    errors?: Record<string, string>;
    details?: unknown;
    retryAfterSeconds?: number;
    // Only on 500 / 9001: 12 lowercase hex chars naming the recorded error.
    // Sent as null when the server couldn't compute it.
    errorRef?: string | null;
}

// --- §3 Auth ---

export interface AuthResponseDto {
    accessToken: string;
    refreshToken: string | null;
    userId: string;
    email: string | null;
    role: PlatformRole;
    firstName: string | null;
    lastName: string | null;
    profilePictureUrl: string | null;
    authProvider: AuthProvider;
    isGuestAccount: boolean;
    status: AccountStatus;
    createdAt: string;
    // True only when this request created the account (KAN-331). Missing from older backends.
    newAccount?: boolean;
    // Only set for a guest joining through a shared invite link; null otherwise.
    guestKey: string | null;
}

// What the browser actually gets back from our own /api/auth/* BFF routes —
// same as AuthResponseDto minus refreshToken/guestKey, which never leave the
// server (they live only in the httpOnly cookies those routes set).
export interface AuthSessionDto {
    accessToken: string;
    userId: string;
    email: string | null;
    role: PlatformRole;
    firstName: string | null;
    lastName: string | null;
    profilePictureUrl: string | null;
    authProvider: AuthProvider;
    isGuestAccount: boolean;
    status: AccountStatus;
    createdAt: string;
    // True only on the response to the request that created the account.
    newAccount?: boolean;
}

// Where a sign-up came from. Validated by Spring (400 if malformed); lib/signupSource.ts trims to the same caps.
export interface VisitSourceDto {
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    adClick: boolean;
    referrerHost: string | null;
    landingPage: string;
}

export interface RegisterRequestDto {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    // The Community Guidelines version the user ticked (GET /api/legal/community-guidelines).
    // Not the current one → 400 3037 GUIDELINES_VERSION_MISMATCH, nothing created.
    acceptedGuidelinesVersion: string;
    // The Terms of Use version the user ticked (GET /api/legal/documents/terms).
    // Not the current one → 400 3043 TERMS_VERSION_MISMATCH, nothing created.
    acceptedTermsVersion: string;
    // The 18+ confirmation (Terms §3). Must be true.
    adultConfirmed: true;
    inviteToken?: string;
    subscribeToNewsletter?: boolean;
    // 'CODE' mails a 6-digit code (the create wizard) instead of a link. Default 'LINK'.
    emailVerification?: 'LINK' | 'CODE';
    // All-or-nothing: an invalid profile is a 400 and no account is created.
    // VIES may leave it PENDING, so read GET /api/me/business-profile afterwards.
    businessProfile?: BusinessProfileRequestDto | null;
    // Saved on the account only when this request creates it.
    visitSource?: VisitSourceDto;
}

export interface LoginRequestDto {
    email: string;
    password: string;
    inviteToken?: string;
}

export type OAuthProviderName = 'GOOGLE' | 'APPLE';

// A name the provider gave the client outside its ID token. Apple's token never has
// one: Apple hands it over once, on the first sign-in, and never again.
export interface OAuthProfileName {
    firstName?: string;
    lastName?: string;
}

export interface OAuthLoginRequestDto extends OAuthProfileName {
    idToken: string;
    inviteToken?: string;
    // Read only when the token would create a new account. Missing any of them
    // then → 400 3044 SIGNUP_ACCEPTANCE_REQUIRED (details: SignupAcceptanceRequiredDetails),
    // nothing created: resend the same idToken with them. Stale → 3043 / 3037.
    acceptedTermsVersion?: string;
    acceptedGuidelinesVersion?: string;
    adultConfirmed?: boolean;
    // Saved on the account only when this request creates it.
    visitSource?: VisitSourceDto;
    // firstName/lastName (from OAuthProfileName): used only when this request creates
    // the account and the token has no name of its own.
}

// `details` of a 3044 response.
export interface SignupAcceptanceRequiredDetails {
    currentTermsVersion: string;
    currentGuidelinesVersion: string;
}

export interface RefreshRequestDto {
    refreshToken: string;
}

export interface LogoutRequestDto {
    refreshToken: string;
}

// --- §4 Users, Me, Sessions, Notifications ---

// Notifications are produced by backend sweeps/actions; clients can only read,
// mark read, mark all read, and dismiss them.
// BREAKING 2026-09-18: REFUND_APPROVED/REFUND_REJECTED replaced by the three
// WITHDRAWAL_* types — nothing emits the old pair any more (billing-fe-guide §10).
// STORAGE_TRIM_* (2026-09-23): media above a lowered storage limit will be deleted.
export type BillingNotificationType =
    'WITHDRAWAL_REFUNDED' | 'WITHDRAWAL_HELD' | 'WITHDRAWAL_WITHHELD' | 'STORAGE_TRIM_SCHEDULED' | 'STORAGE_TRIM_WARNING';

export type NotificationCategory = 'LIMIT' | 'OFFER' | 'TIP' | 'SYSTEM' | 'BILLING' | (string & {});
export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

// 2026-09-04: ctaRoute (a literal path) is gone, replaced by ctaTarget + ctaParams — the app
// resolves the route itself. Closed but growable set; treat an unrecognized value defensively.
// See docs/integration guides/notification-cta-target-fe-integration.md.
export type NotificationCtaTarget =
    | 'EVENT_PLAN_SETTINGS'
    | 'EVENT_GALLERY'
    | 'EVENT_GUESTS'
    | 'EVENT_COVERAGE_EXTEND'
    | 'EVENT_WISHBOOK'
    | 'EVENT_VENDORS'
    | 'EVENT_VENDOR_PAGE'
    // One post over the feed, { eventId, postId } (sneak peek, 2026-10-29).
    | 'EVENT_POST';

export interface NotificationResponseDto {
    id: string;
    recipientMemberId: string | null;
    eventId?: string | null;
    eventTitle?: string | null;
    type: string;
    category?: NotificationCategory | null;
    severity?: NotificationSeverity | null;
    title?: string | null;
    body?: string | null;
    ctaLabel?: string | null;
    ctaTarget?: NotificationCtaTarget | null;
    ctaParams?: Record<string, string>;
    expiresAt?: string | null;
    referenceType: string | null;
    referenceId: string | null;
    payload: Record<string, unknown>;
    readAt: string | null;
    createdAt: string;
    deletedAt: string | null;
}

export interface NotificationUnreadCountDto {
    unreadCount?: number;
    count?: number;
}

export interface SessionResponseDto {
    id: string;
    userId: string;
    ipAddress: string;
    userAgent: string;
    refreshTokenHash: string;
    expiresAt: string;
    createdAt: string;
    revokedAt: string | null;
}

export interface UserRequestDto {
    email?: string;
    authProvider?: AuthProvider;
    isGuestAccount?: boolean;
    status?: AccountStatus;
    platformRole?: PlatformRole;
    eventCreationLocked?: boolean;
}

export interface ProvisionedUserRequestDto {
    email: string;
    firstName: string;
    lastName: string;
}

export interface UserResponseDto {
    id: string;
    email: string | null;
    emailVerified: boolean;
    firstName: string | null;
    lastName: string | null;
    profilePictureUrl: string | null;
    authProvider: AuthProvider;
    isGuestAccount: boolean;
    status: AccountStatus;
    platformRole: PlatformRole;
    eventCreationLocked: boolean;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    // Stored preference for anything localized outside a request (notification
    // emails, invitation emails) — independent of Accept-Language. See
    // docs/integration guides/backend-localization-fe-integration.md §5. null = none set.
    locale: Locale | null;
    // True until the user accepts currentGuidelinesVersion; until then every
    // write is 403 4013. Null only on admin user endpoints, never on /api/me.
    guidelinesAcceptanceRequired: boolean | null;
    currentGuidelinesVersion: string | null;
    // True until the user accepts currentTermsVersion (or a later one) and has
    // confirmed being 18+; until then every write is 403 4020. Same nulls as above.
    termsAcceptanceRequired: boolean | null;
    currentTermsVersion: string | null;
    // The account opens a partner page (verified email matching an active partner). Null off /api/me.
    partner?: boolean | null;
    // The account opens the business page (a vendor profile, or a vendor in an event). Null off /api/me.
    vendor?: boolean | null;
    signupSource?: SignupSourceDto | null;
}

export interface MeUpdateRequestDto {
    firstName?: string;
    lastName?: string;
    locale?: Locale;
}

export interface ChangePasswordRequestDto {
    currentPassword: string;
    newPassword: string;
}

// --- Business profile (business-buyers-fe-integration.md §2, 2026-09-24) ---
// Only VALID makes the account a business buyer. PENDING and INVALID buy as a consumer.
export type ViesStatus = 'PENDING' | 'VALID' | 'INVALID';

// PUT /api/me/business-profile — create or replace; every PUT starts a new VIES check.
export interface BusinessProfileRequestDto {
    legalName: string;
    // VIES code: EL for Greece (not GR), XI for Northern Ireland.
    countryCode: string;
    vatNumber: string;
    addressLine1: string;
    addressLine2?: string | null;
    city: string;
    postalCode: string;
}

// GET/PUT /api/me/business-profile. GET is 404 when there is none.
export interface BusinessProfileResponseDto {
    legalName: string;
    countryCode: string;
    vatNumber: string; // without the prefix
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string;
    viesStatus: ViesStatus;
    viesSubmittedAt: string;
    viesCheckedAt: string | null;
    business: boolean;
}

// --- §5 Event domain ---

export interface EventRequestDto {
    title: string;
    // Required — there is no free plan to fall back to.
    planTierCode: PlanTierCode;
    // One of the plan's live initialOptions. Required when a host creates an
    // event (400 COVERAGE_OPTION_INVALID without it); optional when an admin
    // provisions one, which then gets the plan's shortest duration.
    coverageOptionId?: string;
    subtitle?: string;
    description?: string;
    eventType: EventTypeConvention;
    visibility: EventVisibility; // required on this DTO despite the entity's DB default of PRIVATE
    // Optional since KAN-108: a plan with requirements.needsSchedule false sends none of startAt, endAt, timezone
    // or location; one with needsVenue false sends no location. A plan that needs a schedule gets 400 3133 without
    // startAt, and startAt needs timezone (3008).
    startAt?: string;
    endAt?: string; // optional — omitted, the server fills startAt + 24h
    timezone?: string;
    locationName?: string;
    locationAddress?: string;
    mapsUrl?: string;
    coverMediaId?: string;
    brandingSettings: Record<string, unknown>; // required — send {} if none
    rsvpDeadline?: string;
    initialSessionTitle?: string;
    // Added 2026-10-05: a preset from GET /api/theme-presets?eventType=. Applied in the create
    // transaction; 409 5012 (plan lacks theme) or 5143 (not selectable) and no event is created.
    themePresetId?: string | null;
    // The trial the event is made from, at the revision its owner saw. Its key goes in the header.
    invitationTrial?: { id: string; revision: number };
}

export interface AdminProvisionEventRequestDto {
    hostUserId: string;
    event: EventRequestDto;
    // Emails the host a welcome; the server treats a missing value as true.
    notifyHost?: boolean;
    // Module settings saved with the event, in the same request (max 50). One refused setting
    // (400, 409) and no event is created. A vendors setting turns vendors on for this event.
    moduleConfigs?: AdminProvisionModuleConfig[];
    // Added 2026-11-11: schedule items after the main session, in order (max 20); the plan must
    // include the schedule. One refused item (e.g. 409 session limit) and no event is created.
    schedule?: AdminProvisionScheduleItem[];
    // Added 2026-11-11: the gift account, set for the primary host; the plan must include the
    // wishlist. An invalid IBAN (400) and no event is created.
    giftAccount?: EventGiftAccountRequestDto;
}

export interface AdminProvisionScheduleItem {
    title: string;
    description?: string;
    startAt?: string;
    endAt?: string;
    locationName?: string;
    // Added 2026-11-16 (KAN-84).
    locationAddress?: string;
    mapsUrl?: string;
    // The reception venue of a wedding or baptism; at most one.
    isSecondary?: boolean;
}

// One setting as PUT .../modules/{moduleKey}/config/{configKey} takes it: extra, enabled or value, exactly one.
export interface AdminProvisionModuleConfig {
    moduleKey: ModuleKey;
    configKey: string;
    extra?: number | null;
    enabled?: boolean | null;
    value?: unknown;
}

export type AdminEmailTemplateKey = 'PASSWORD_RESET' | 'PROVISIONED_HOST_WELCOME' | 'EMAIL_VERIFICATION' | 'CUSTOM';

export type AdminEmailUnavailableReason =
    'ACCOUNT_DELETED' | 'NO_EMAIL' | 'NOT_ACTIVE' | 'NOT_PASSWORD_ACCOUNT' | 'ALREADY_VERIFIED' | 'NO_HOSTED_EVENTS';

export interface AdminEmailTemplateDto {
    key: AdminEmailTemplateKey;
    available: boolean;
    unavailableReason: AdminEmailUnavailableReason | null;
}

export interface AdminEmailRequestDto {
    template: AdminEmailTemplateKey;
    // Defaults to the account's saved language.
    locale?: Locale;
    eventId?: string;
    subject?: string;
    body?: string;
}

// The email as it will be delivered; token links hold a placeholder.
export interface AdminEmailPreviewDto {
    to: string;
    subject: string;
    html: string;
    text: string;
}

export interface AdminWelcomePreviewRequestDto {
    hostUserId: string;
    title: string;
    startAt?: string;
    timezone?: string;
    locationName?: string;
    locationAddress?: string;
    locale?: Locale;
}

export interface EventThemeFontDto {
    key: string; // CSS family is "theme-" + key
    fallback: 'serif' | 'sans-serif';
    url: string; // FE-origin path, /api/theme-fonts/<key>/<version>.woff2
}

// QR card layout (qr-card-layout-editor spec): boxes in A6 millimetres from the card's top-left corner.
export type QrCardTextAlign = 'left' | 'center' | 'right';
// Boxes may overlap (KAN-103): the code draws on top, then the fields in order.
export interface QrCardLayoutDto {
    title: { x: number; y: number; width: number; height: number; maxSize: number; align: QrCardTextAlign } | null; // null = removed
    code: { x: number; y: number; size: number; panel: boolean; radius: number };
    // text: the design's scan-line wording by QrCardWordingKey, en and/or el. A missing one prints the standard line.
    lines: {
        x: number;
        y: number;
        width: number;
        height: number;
        textSize: number;
        align: QrCardTextAlign;
        text?: Partial<Record<QrCardWordingKey, LocalizedText>> | null;
    };
    fields?: QrCardTextFieldDto[]; // up to 5; absent on layouts saved before KAN-103
    // The picture tiles' box. null = removed; absent on layouts saved before it, which also means no tiles.
    features?: { x: number; y: number; width: number; height: number } | null;
    logo?: QrCardLogoDto | null; // null or absent = no logo
}

// The full StoryWall logo (icon and wordmark) at a fixed shape: its height is width × 32 / 140.
// color: null = the brand colours, #RRGGBB = the whole logo in that one colour.
export interface QrCardLogoDto {
    x: number;
    y: number;
    width: number;
    color: string | null;
}

// The scan lines a design can word: one per thing a code opens (QrCardPage.lines), and the gift card's.
export type QrCardWordingKey = 'join' | 'invitation' | 'gallery' | 'guestWish' | 'guestBoth' | 'gift';

// fixed: prints `text`. host: prints what the host types (nothing when empty), with `label` and `placeholder` on the input.
export type QrCardFieldKind = 'fixed' | 'host';
export type QrCardFieldFont = 'heading' | 'body';
export interface QrCardTextFieldDto {
    id: string;
    kind: QrCardFieldKind;
    x: number;
    y: number;
    width: number;
    height: number;
    textSize: number;
    align: QrCardTextAlign;
    font: QrCardFieldFont;
    bold: boolean;
    color: string; // #RRGGBB
    text: LocalizedText | null; // fixed only, en + el
    label: LocalizedText | null; // host only, en + el
    placeholder: LocalizedText | null; // host only, en + el, may be blank
}

// The paper sizes a card prints at. One SVG serves both: A5 is A6 drawn larger.
export type QrCardSize = 'A6' | 'A5';

// QR card templates (qr-card-templates-fe-integration.md): A6 card designs a host prints a QR on.
export interface QrCardTemplateDto {
    id: string;
    name: LocalizedText;
    artworkUrl: string; // FE-origin path, /api/qr-card-artwork/<id>/<version>
    textColor: string; // #RRGGBB
    headingFont: EventThemeFontDto | null; // null = the card's own font
    codeColor: string; // #RRGGBB, at least 4.5:1 against white
    centerLogo: boolean;
    layout: QrCardLayoutDto | null; // null = the default layout
    sizes: QrCardSize[]; // ['A6'], or ['A6', 'A5'] when the artwork is wide enough
}

// GET /api/events/{eventId}/qr-card-templates. available: the event has QR cards (drafts included).
// templates: live, with artwork, for the event's type, sorted; empty when available is false.
export interface QrCardTemplateListDto {
    available: boolean;
    templates: QrCardTemplateDto[];
}

// The event's look (event-theme-customization, 2026-10-05). Null when the event has
// no preset, or when the theme module isn't readable for it (kill switch, plan,
// event type) — then the app shows the default look. illustrationUrl is presigned.
export interface EventThemeDto {
    presetKey: string;
    backgroundColor: string; // #RRGGBB, upper-case
    illustrationUrl: string;
    titleColor: string | null; // #RRGGBB; null = ink
    headingFont: EventThemeFontDto | null; // null = the app's fonts
}

// How light a picture is, as WCAG luminance (guestwall-be PageToneDto): on average, its darkest and its lightest tenth.
export interface PictureToneDto {
    mean: number;
    dark: number;
    light: number;
}

// The tones of a Save my date theme's backgrounds (guestwall-be InvitationSlotTonesDto). One is null without a picture
// there, or until it is measured.
export interface ThemeSlotTonesDto {
    top: PictureToneDto | null;
    content: PictureToneDto | null;
    extra: PictureToneDto | null;
}

// GET /api/events/{id}/feed-layout (guestwall-be FeedLayoutDto, KAN-243). 404 when nothing is saved.
export interface FeedLayoutDto {
    themeSlug: string | null; // null = the event's wall theme
    revision: number;
    document: unknown; // an invitation document (lib/invitation/document.ts)
    design: unknown | null; // the Save my date theme's design; null on the wall theme
    // How light the theme's page picture is; null without one or until measured, and absent before guestwall-be KAN-278.
    pageTone?: PictureToneDto | null;
    // How light each of the theme's backgrounds is; absent before the backend measured all three.
    slotTones?: ThemeSlotTonesDto | null;
    imageUrls: Record<string, string>; // image id to URL: the theme's images, the host's feed photos and the event photos the layout uses
    updatedAt: string;
}

// GET /api/public/feed/{token} (guestwall-be PublicFeedDto, KAN-243): the feed as a guest with no account sees it from
// the join link. No posts, stories, members, counts or ids.
export interface PublicFeedDto {
    // The saved layout, members-only sections cut to stubs and Feed mode's sections left out; null with nothing saved.
    layout: FeedLayoutDto | null;
    // What the blocks show of the event (lib/invitation/eventLinks InvitationEventData).
    event: InvitationEventData;
    // While a shown description block uses it.
    description: string | null;
    endAt: string | null;
    wallTheme: EventThemeDto | null;
    // Image id to a URL: the layout's images and the cover.
    imageUrls: Record<string, string>;
    // Guests can reply now: the RSVP module is available.
    rsvpOpen: boolean;
    // Of Save my date and each shown module block's module, the ones the event has now (KAN-246). Missing from an older backend.
    modules?: string[];
    // When the event was made, for the ready invitation of new events. Missing from an older backend.
    createdAt?: string | null;
    // The couple's bank account, only on an invitation without posts whose Gift account section is shown. Null or
    // missing everywhere else.
    giftAccount?: Pick<EventGiftAccountResponseDto, 'iban' | 'accountHolder' | 'bankName' | 'note'> | null;
}

// A photo uploaded for the feed layout (guestwall-be FeedLayoutImageDto). url expires: never store it in a document.
export interface FeedLayoutImageDto {
    mediaId: string;
    url: string;
    contentType: string;
    width: number;
    height: number;
    byteSize: number;
}

// A feed Style preset (guestwall-be TextStylePresetDto): one text's look, the same for every event.
export interface TextStylePresetDto {
    id: string;
    nameEn: string;
    nameEl: string;
    font: string;
    size: number;
    weight: 'NORMAL' | 'BOLD';
    italic: boolean;
    letterSpacing: number;
    uppercase: boolean;
    sortOrder: number;
}

// The drawer sends every field but the order; a drag PATCHes { sortOrder } alone.
export type TextStylePresetRequestDto = Omit<TextStylePresetDto, 'id' | 'sortOrder'>;

// PUT /api/events/{id}/feed-layout (KAN-243). revision: the one the host saw, 0 before the first save;
// a newer one answers 409 with 5208. document.themeId must be the theme's own, or 'wall' with themeSlug null.
export interface FeedLayoutSaveRequestDto {
    revision: number;
    themeSlug: string | null;
    document: unknown;
}

export interface FeedLayoutSaveResponseDto {
    revision: number;
    updatedAt: string;
}

// The frame guests may add to the photos they upload (KAN-304). NONE: no frame is offered.
export type UploadFrame = 'NONE' | 'CLASSIC' | 'LAUREL' | 'CONFETTI';

// Returned by GET /api/events (list) and POST /api/events — flat summary shape.
// GET /api/events/{id} returns EventDetailResponseDto instead (see below).
export interface EventResponseDto {
    id: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    eventType: EventTypeConvention;
    // Missing from a backend older than this field: read it as NONE.
    uploadFrame?: UploadFrame;
    visibility: EventVisibility;
    // null on a lite event without a date (KAN-108), with endAt and timezone.
    startAt: string | null;
    endAt: string | null;
    coverageEndsAt: string | null; // null while DRAFT; pinned at activation
    projectedCoverage: ProjectedCoverageDto | null; // set while DRAFT, null once ACTIVE
    timezone: string | null;
    locationName: string | null;
    locationAddress: string | null;
    mapsUrl: string | null;
    coverMediaId: string | null;
    brandingSettings: Record<string, unknown>;
    theme: EventThemeDto | null;
    rsvpDeadline: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    deletionScheduledFor: string | null; // ISO-8601; non-null while a deletion request is pending
    status: EventStatus;
    // Only a host ever receives a suspended event (storywall-suspension-fe-integration.md §2).
    suspended: boolean;
}

export interface EventScheduleDto {
    // null on a lite event without a date (lite-events-without-date-fe-integration.md §2), with endAt,
    // timezone and projectedCoverage. capabilities.hasSchedule says the same.
    startAt: string | null;
    endAt: string | null;
    // Null while DRAFT. Computed once at activation and never moved by later
    // startAt/endAt edits; only a paid upgrade to a longer duration moves it later.
    // Render the coverage window from this, never from startAt/endAt arithmetic.
    coverageEndsAt: string | null;
    // The mirror image: set while DRAFT, null once ACTIVE. Recomputed on every
    // read, so it follows startAt as the host edits the draft. Exactly one of
    // projectedCoverage / coverageEndsAt is non-null on any event.
    projectedCoverage: ProjectedCoverageDto | null;
    timezone: string | null;
    rsvpDeadline: string | null;
}

// The window a DRAFT event would get if activated at the moment of the request.
export interface ProjectedCoverageDto {
    coverageEndsAt: string;
    hostingMonths: number; // the months of the duration the draft is on
}

export interface EventLocationDto {
    name: string | null;
    address: string | null;
    mapsUrl: string | null;
}

export interface EventRsvpSummaryDto {
    totalMembers: number;
    attending: number;
    declined: number;
    noResponse: number;
}

export type EventKind = 'FULL' | 'LITE';
export type EventHome = 'FEED' | 'GALLERY' | 'WISHBOOK' | 'MANAGE';

// What an event can do, worked out by the backend (event-capabilities-fe-integration.md §1). Read it through
// lib/eventCapabilities.ts, never module keys. kind, home and the shows* flags follow what the event paid for,
// whatever its state; guestCodeActions follows what a guest can do right now.
export interface EventCapabilitiesDto {
    kind: EventKind;
    home: EventHome;
    takesGuests: boolean;
    hasSchedule: boolean;
    showsDetailsSettings: boolean;
    showsShareLinks: boolean;
    showsGuestCode: boolean;
    guestCodeActions: QrGuestAction[];
}

// Returned by GET /api/events/{id} only (not the list endpoint), added
// 2026-07-30. Everything that scales with event activity — posts, comments,
// reactions, stories, individual media, individual RSVPs, playlist
// suggestions/votes — is intentionally excluded; fetch those from their own
// paginatable endpoints.
export interface EventDetailResponseDto {
    id: string;
    title: string;
    subtitle: string | null;
    description: string | null;
    eventType: EventTypeConvention;
    // Missing from a backend older than this field: read it as NONE.
    uploadFrame?: UploadFrame;
    visibility: EventVisibility;
    schedule: EventScheduleDto;
    location: EventLocationDto;
    // Resolved, with a fresh presigned mediaUrl.
    // Only for drawing it: uploaderMemberId, anonymousUploaderName, originalFilename and storageKey come back null, metadata {}.
    coverMedia: MediaResponseDto | null;
    brandingSettings: Record<string, unknown>;
    // Replaces the cover banner on the event home; the cover still feeds share previews and cards.
    theme: EventThemeDto | null;
    hosts: EventHostResponseDto[]; // only the primary host when co_hosts is off
    modules: EventModuleResponseDto[];
    // Added 2026-11-03 (KAN-107). Missing from a demo snapshot taken before then.
    capabilities?: EventCapabilitiesDto;
    sessions: EventSessionResponseDto[] | null; // null when schedule is off
    rsvpSummary: EventRsvpSummaryDto | null; // null when rsvp is off
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    deletionScheduledFor: string | null; // ISO-8601; non-null while a deletion request is pending
    status: EventStatus;
    // A host's suspended event: show SuspendedEventView and nothing else. modules, sessions,
    // rsvpSummary and hosts are degraded while suspended and must not be read.
    suspended: boolean;
    suspension: EventSuspensionDto | null;
    // The partner card the feed shows (2026-10-08); null when none should show.
    partnerBranding: PartnerBrandingDto | null;
    // Hosts only: an admin linked a partner and no host has answered yet.
    partnerBrandingPrompt: PartnerBrandingNoticeDto | null;
    // The link name of the event's online invitation while guests can open it; null otherwise. Missing from an older backend.
    invitationSlug?: string | null;
    // Members only: the event's upload code while it takes photos, so the feed can open the upload page. Null otherwise.
    uploadToken?: string | null;
}

// --- Partner feed branding (collaborator-feed-branding-design.md, 2026-10-08) ---
export type BrandingVariant = 'FEATURE_CARD' | 'COMPACT_ROW' | 'CREDIT';
export type PartnerRole = 'PLANNER' | 'VENUE' | 'PHOTOGRAPHER' | 'VIDEOGRAPHER' | 'DECORATION' | 'CATERING' | 'MUSIC' | 'OTHER';
export type BrandingSource = 'CODE' | 'ADMIN';

export interface PartnerBrandingTextDto {
    el: string;
    en: string;
}

// Insert a card after post firstAfter, then every `every` posts, counting from 1 across the feed.
export interface PartnerBrandingPlacementDto {
    firstAfter: number;
    every: number;
}

export interface PartnerBrandingDto {
    variant: BrandingVariant;
    displayName: string;
    role: PartnerRole;
    logoUrl: string; // presigned
    coverUrl: string; // presigned
    tagline: PartnerBrandingTextDto;
    services: PartnerBrandingTextDto;
    // Relative to the API origin: a public 302 redirect that counts the tap. Null in a card preview.
    linkUrl: string | null;
    // Null in a card preview.
    placement: PartnerBrandingPlacementDto | null;
    // KAN-20: only on an approved partner's card, never on the partner's own. Absent or null: no "Ask about my date".
    inquiry?: InquiryStateDto | null;
}

// --- Vendors in the event ---

export type VendorCapability =
    'PRO_ALBUM' | 'SCHEDULE_EDIT' | 'ANNOUNCE' | 'RSVP_REPORT' | 'QR_READ' | 'SONG_REQUESTS' | 'PRINT_PICKS' | 'SNEAK_PEEK';
export type MediaCollection = 'GUEST' | 'PRO';
// Why a vendor's tools are off. Null in VendorMeDto while they are open.
export type VendorToolsOff = 'MODULE_OFF' | 'TYPE_NOT_ALLOWED' | 'ACCESS_ENDED';

// GET /api/events/{eventId}/vendors/links — host only. Build the URL with routes.inviteToken.
// The backend also sends createdAt (the first creation time, unchanged by a reset): not typed here, never shown.
export interface VendorLinkDto {
    vendorType: PartnerRole;
    inviteToken: string;
}

// --- Guest inquiries (KAN-20) ---

// Present on a partner's card for anyone but that partner. canAsk is false once sentAt is set.
export interface InquiryStateDto {
    canAsk: boolean;
    sentAt: string | null;
}

// POST …/vendors/{vendorId}/inquiries and …/partner-branding/inquiries. eventDate is YYYY-MM-DD.
export interface GuestInquiryRequestDto {
    eventDate: string;
    phone?: string;
    email?: string;
    note?: string;
    consent: boolean;
}

export interface GuestInquirySentDto {
    sentAt: string;
}

export type GuestInquiryStatus = 'NEW' | 'DONE';

// GET /api/me/business/inquiries — one row of the partner's list.
export interface GuestInquiryDto {
    id: string;
    guestName: string;
    eventTitle: string;
    eventDate: string; // YYYY-MM-DD
    phone: string | null;
    email: string | null;
    note: string | null;
    status: GuestInquiryStatus;
    createdAt: string;
}

// GET /api/events/{eventId}/vendors — any member. The two flags come only for hosts and for the vendor's own row.
export interface VendorRowDto {
    id: string;
    memberId: string | null;
    vendorType: PartnerRole;
    // Null for a host's view of a vendor who hasn't filled in their profile yet.
    businessName: string | null;
    // Absent when the vendor has none.
    description?: string | null;
    serviceTags?: VendorServiceTag[];
    // The handle, without the @.
    instagram?: string | null;
    website?: string | null;
    // The Instagram link as @handle, else the website. Kept for older screens; use instagram and website.
    link: string | null;
    // Only for an approved partner who chose to show them.
    phone?: string | null;
    email?: string | null;
    logoUrl: string | null;
    // The vendor's wide cover photo; absent when they have none.
    bannerUrl?: string | null;
    joinedAt: string;
    hiddenByHost?: boolean;
    optedOut?: boolean;
    // KAN-20: only on an approved partner's card, never on the partner's own. Absent or null: no "Ask about my date".
    inquiry?: InquiryStateDto | null;
}

// GET /api/events/{eventId}/vendors/me — 404 when the caller is not a vendor of the event.
export interface VendorMeDto {
    vendorId: string;
    vendorType: PartnerRole;
    // Empty while the tools are off. A tool is open when accessOpen is true and this contains it.
    capabilities: VendorCapability[];
    // Null when the vendors module is off for the event.
    accessEndsAt: string | null;
    accessOpen: boolean;
    profileComplete: boolean;
    showPartnerPrompt: boolean;
    // Set only for types with the Pro album, and still set while the tools are off. The allowance can be 0.
    proStorageBytes: number | null;
    proUsedBytes: number | null;
    // The caller's own list flags (their row is not in the guest list while hidden).
    optedOut: boolean;
    hiddenByHost: boolean;
    toolsOff: VendorToolsOff | null;
    // An approved partner, who can list priced services (print picks spec 2026-10-23).
    approvedPartner: boolean;
    // Null for types without the sneak peek (spec 2026-10-29).
    sneakPeek: SneakPeekSummaryDto | null;
}

// One sneak peek per vendor per event. `used` stays true after a delete (postId and content null, mediaIds empty).
export interface SneakPeekSummaryDto {
    postId: string | null;
    mediaIds: string[];
    content: string | null;
    used: boolean;
}

// POST …/vendors/me/sneak-peek: 1–20 of the vendor's own ready Pro items, in display order.
export interface SneakPeekRequestDto {
    mediaIds: string[];
    content?: string | null;
}

// PATCH …/vendors/me/sneak-peek: an absent field is unchanged; content "" clears the caption.
export interface SneakPeekPatchDto {
    mediaIds?: string[];
    content?: string;
}

// GET …/vendors/me/reach. Every vendor gets guests and listTaps; the optional fields come only for partners,
// and the Pro ones only for types with a Pro album. partnerCardTaps is 0 when their card never ran here.
export interface VendorReachDto {
    guests: number;
    listTaps: number;
    proViewers?: number;
    proViews?: number;
    postViewers?: number;
    reactions?: number;
    comments?: number;
    partnerCardTaps?: number;
    partner: boolean;
}

// POST /api/events/{eventId}/views. Each list at most 50. Always 204 for members.
export interface ContentViewsRequestDto {
    mediaIds: string[];
    postIds: string[];
}

// Print picks (spec 2026-10-23). Prices are euro cents.
export type VendorServiceKind = 'PRINT' | 'OTHER';

export interface VendorServiceItemDto {
    id: string;
    kind: VendorServiceKind;
    label: string;
    priceCents: number;
    currency: string;
    sortOrder: number;
}

// Only PRINT is accepted for now; OTHER is reserved.
// Label max 40, price 0..100000 cents, sortOrder 0..999.
export interface VendorServiceItemRequestDto {
    kind: VendorServiceKind;
    label: string;
    priceCents: number;
    sortOrder?: number;
}

export type GuestPrintScope = 'OFF' | 'OWN' | 'ANY';

export interface PrintSizeDto {
    id: string;
    label: string;
    priceCents: number;
    currency: string;
}

export interface PrintPhotographerDto {
    vendorId: string;
    businessName: string | null;
    logoUrl: string | null;
    // Never null: only open photographers are listed.
    accessEndsAt: string;
    // Hosts and the photographer themself; null for guests.
    hostPrintsIncluded: number | null;
    // Empty when the photographer has no sizes or is not an approved partner.
    sizes: PrintSizeDto[];
}

export interface PrintPicksContextDto {
    guestScope: GuestPrintScope;
    photographers: PrintPhotographerDto[];
}

export type PrintListOwnerKind = 'HOST' | 'GUEST';
export type PrintListStatus = 'OPEN' | 'SENT';

export interface PrintListItemDto {
    id: string;
    mediaId: string;
    // Null once the photo was deleted from the gallery (removed is then true).
    media: MediaResponseDto | null;
    removed: boolean;
    // Size and price are null for a photographer without sizes or who is not an approved partner.
    sizeId: string | null;
    sizeLabel: string | null;
    unitPriceCents: number | null;
    copies: number;
}

export interface PrintListDto {
    // Null for a host list nobody has written to yet.
    id: string | null;
    vendorId: string;
    ownerKind: PrintListOwnerKind;
    status: PrintListStatus;
    sentAt: string | null;
    ownerName: string | null;
    // Sent guest lists, photographer's view only.
    contactEmail: string | null;
    contactPhone: string | null;
    // Copied at send; null on open lists.
    totalCents: number | null;
    removedCount: number;
    items: PrintListItemDto[];
}

// PATCH of one print pick: size, copies, or both.
export type PrintItemPatch = { sizeId?: string; copies?: number };

export interface PrintListArchiveManifestDto {
    parts: { part: number; itemCount: number; bytes: number }[];
}

// PATCH /api/events/{eventId}/vendors/{vendorId}: a host sends hiddenByHost, the vendor sends optedOut. Exactly one.
export interface VendorPatchDto {
    hiddenByHost?: boolean;
    optedOut?: boolean;
}

// GET/PUT /api/me/vendor-profile — GET is 404 until the first save.
// A service a vendor shows on their card, from their type's list (lib/vendors VENDOR_SERVICE_TAGS).
export type VendorServiceTag =
    | 'DRONE'
    | 'ALBUM'
    | 'PRINTS'
    | 'PHOTO_BOOTH'
    | 'PRE_WEDDING'
    | 'SAME_DAY_EDIT'
    | 'HIGHLIGHTS'
    | 'FULL_FILM'
    | 'LIVE_STREAMING'
    | 'DJ'
    | 'LIVE_MUSIC'
    | 'SOUND'
    | 'LIGHTING'
    | 'CHURCH'
    | 'DANCE_FLOOR'
    | 'FLOWERS'
    | 'TABLES'
    | 'BALLOONS'
    | 'BAPTISM'
    | 'BUFFET'
    | 'SERVED'
    | 'SWEETS'
    | 'CAKE'
    | 'BAR'
    | 'FINGER_FOOD'
    | 'OUTDOOR'
    | 'INDOOR'
    | 'SEASIDE'
    | 'ACCOMMODATION'
    | 'PARKING'
    | 'CHURCH_NEARBY'
    | 'FULL_PLANNING'
    | 'DAY_COORDINATION'
    | 'DESTINATION'
    | 'BUDGET'
    | 'SUPPLIERS';

export interface VendorProfileDto {
    businessName: string;
    vendorType: PartnerRole;
    description?: string | null;
    serviceTags?: VendorServiceTag[];
    // The handle, without the @.
    instagram?: string | null;
    website?: string | null;
    // As in VendorRowDto.
    link: string | null;
    // The vendor's own; guests see them only while the vendor is an approved partner and the switch is on.
    contactPhone?: string | null;
    contactEmail?: string | null;
    showPhone?: boolean;
    showEmail?: boolean;
    logoUrl: string | null;
    bannerUrl?: string | null;
    partnerPromptDismissed: boolean;
}

// PUT /api/me/vendor-profile. Every field after the type is optional; null or "" clears it.
export interface VendorProfileRequestDto {
    businessName: string;
    vendorType: PartnerRole;
    description: string | null;
    serviceTags: VendorServiceTag[];
    instagram: string | null;
    website: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
    showPhone: boolean;
    showEmail: boolean;
}

export interface ProCreditDto {
    // Null when the vendor has no profile.
    businessName: string | null;
    vendorType: PartnerRole;
}

// PATCH /api/events/{eventId}/playlist-suggestions/{id}/played -> PlaylistSuggestionLeaderboardDto (rank 0).
export interface PlaylistPlayedRequestDto {
    played: boolean;
}

// The notice a couple accepts: at checkout for a branded partner's code, or as the host prompt.
export interface PartnerBrandingNoticeDto {
    displayName: string;
    noticeVersion: string;
}

// POST /api/events/{eventId}/partner-branding/acceptance — host only; 409 5153 when the version is outdated.
export interface PartnerBrandingAcceptanceRequestDto {
    noticeVersion: string;
}

// PUT /api/admin/collaborators/{id}/branding — a full replacement; blank clears a field (409 5152 while enabled).
export interface CollaboratorBrandingRequestDto {
    displayName: string | null; // max 80
    role: PartnerRole | null;
    taglineEl: string | null; // max 120
    taglineEn: string | null;
    servicesEl: string | null;
    servicesEn: string | null;
}

// PUT /api/admin/events/{eventId}/partner-branding
export interface EventPartnerBrandingRequestDto {
    collaboratorId: string;
}

// GET /api/admin/events/{eventId}/partner-branding — 404 when the event has no link.
export interface EventPartnerBrandingResponseDto {
    eventId: string;
    collaboratorId: string;
    displayName: string;
    source: BrandingSource;
    variant: BrandingVariant;
    acceptedAt: string | null;
    noticeVersion: string | null;
    assignedBy: string | null;
    // Guests see the card right now.
    showing: boolean;
}

// GET /api/admin/partner-branding/report?from&to — clicks per card design. No impressions.
export interface PartnerBrandingReportDto {
    from: string;
    to: string;
    firstAfter: number;
    every: number;
    variants: PartnerBrandingVariantRowDto[];
}

export interface PartnerBrandingVariantRowDto {
    variant: BrandingVariant;
    events: number;
    cardSlots: number;
    clicks: number;
    clicksPerEvent: number; // 0 when events is 0
    clicksPerCardSlot: number; // 0 when cardSlots is 0
}

// --- Public partner program (2026-10-10-business-partner-landing-design.md) ---

// GET /api/public/partner-program — public, the same for everyone.
export interface PartnerProgramSummaryDto {
    foundingSpotsTotal: number;
    // Never negative; 0 once every founding spot is taken.
    foundingSpotsLeft: number;
}

// POST /api/public/partner-applications — public.
// 201 PartnerApplicationResponseDto; 400 field errors; 409 a pending application
// already exists for this email; 429 rate limited per IP.
export interface PartnerApplicationRequestDto {
    name: string;
    businessName: string;
    role: PartnerRole;
    email: string;
    // A website URL or an @handle.
    link: string;
    // ISO 3166-1 alpha-2.
    countryCode: string;
    phone: string | null;
    locale: string;
    consent: true;
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    // Honeypot: always '' from a person. Spring answers 201 and stores nothing when it isn't.
    website: string;
}

export interface PartnerApplicationResponseDto {
    id: string;
}

export type PartnerApplicationStatus = 'PENDING' | 'APPROVED' | 'DECLINED';

// GET /api/admin/partner-applications(/{id}). Newest first.
export interface AdminPartnerApplicationDto {
    id: string;
    status: PartnerApplicationStatus;
    createdAt: string;
    name: string;
    businessName: string;
    role: PartnerRole;
    email: string;
    // An https URL or an @handle.
    link: string;
    // ISO 3166-1 alpha-2.
    countryCode: string;
    phone: string | null;
    locale: string;
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    decidedAt: string | null;
    decidedByEmail: string | null;
    declineReason: string | null;
    // Set once approved.
    collaboratorId: string | null;
}

// POST /api/admin/partner-applications/{id}/approve -> 200 { collaboratorId }.
// 409 5189 not pending, 5190 no founding spots, 5191 email already a partner (details.collaboratorId).
export interface ApprovePartnerApplicationRequestDto {
    founding: boolean;
}

export interface ApprovePartnerApplicationResponseDto {
    collaboratorId: string;
}

// POST /api/admin/partner-applications/{id}/decline -> 200 AdminPartnerApplicationDto. 409 5189.
export interface DeclinePartnerApplicationRequestDto {
    // Sent to the applicant as written. null sends a short generic line instead.
    reason: string | null;
}

// Why a StoryWall is suspended. ground, rule and explanation are null if the decision row was deleted.
export interface EventSuspensionDto {
    suspendedAt: string;
    ground: StatementGround | null;
    rule: GuidelinesRule | null;
    explanation: string | null; // the admin's words, verbatim; render as plain text
    reference: string; // the #REF the statement email quoted
    closedAt: string | null; // set once an admin closed it: it can't come back
    deletesOn: string | null; // set with closedAt
    contactEmail: string | null; // where to write to disagree; null = leave the address out
    primaryHost: boolean; // the caller is the primary host: show the billing-and-withdrawal link
    // Added 2026-10-09: set only when an admin closed it for a non-policy reason; ground and rule are then null.
    operationalReason: OperationalCloseReason | null;
}

export interface CheckoutResponseDto {
    orderId: string;
    redirectUrl: string;
    // Added 2026-09-24 (business-buyers-fe-integration.md §1).
    buyerType: BuyerType;
    // The order's pinned breakdown: exactly what the payment page charges (2026-09-24).
    breakdown: PriceBreakdown;
}

// POST /api/events/{id}/orders/{orderId}/sync (billing-fe-guide.md §6 step 5, 2026-10-11).
export interface OrderSyncResponseDto {
    status: OrderStatus;
}

// Shared by activation and upgrade checkout — the consent Directive 2011/83/EU
// art. 14(3)/(4)(a) requires before a paid service may begin inside the
// withdrawal window. Both booleans MUST be sent true; termsVersion comes from
// AppConfigResponseDto.withdrawal.termsVersion. Added 2026-09-18 — a body is now
// required on both checkout endpoints, where none was required before.
// Since 2026-09-24 a VIES-confirmed business buyer may omit both booleans
// (business-buyers-fe-integration.md §1); a consumer must still send both true.
export interface WithdrawalConsentDto {
    requestsImmediateStart?: boolean;
    acknowledgesWithdrawalTerms?: boolean;
    termsVersion: string;
}

// The last campaign link the browser came through. Kept only when it matches a saved link.
export interface CheckoutAttributionDto {
    source: string;
    medium: string;
    campaign: string;
}

// TikTok's _ttp cookie and the ad link's ttclid, sent with a checkout only with ads consent (KAN-331).
export interface AdTrackingDto {
    ttp: string | null;
    ttclid: string | null;
}

// POST /api/events/{eventId}/checkout — host, DRAFT only (billing-fe-guide §6).
export interface CheckoutRequestDto extends WithdrawalConsentDto {
    attribution?: CheckoutAttributionDto;
    adTracking?: AdTrackingDto;
    collaborationCode?: string;
    // Required when the code's preview carried partnerBranding (else 400); ignored otherwise.
    acceptsPartnerBranding?: boolean;
    // Echo the preview's partnerBranding.noticeVersion.
    partnerBrandingNoticeVersion?: string;
}
export interface CollaborationCodePreviewRequestDto {
    collaborationCode: string;
    targetPlanTierCode?: string;
    // Required with targetPlanTierCode since 2026-09-23: the upgrade duration being priced.
    targetCoverageOptionId?: string;
}
export interface CreateEventCodePreviewRequestDto {
    eventType: EventTypeConvention;
    planTierCode: PlanTierCode;
    // Required since 2026-09-23: the code discounts that duration's price.
    coverageOptionId: string;
    collaborationCode: string;
}
export interface CollaborationCodePreviewResponseDto {
    label: string;
    discountPercent: number;
    combinedDiscountPercent: number;
    payableAmountMinor: number;
    currency: string;
    // 2026-09-24: the activation with the code applied (add-ons included on an
    // existing event), or the upgrade on an upgrade preview.
    breakdown: PriceBreakdown;
    // Set only when the code's partner has feed branding: the notice the couple must accept to use it.
    partnerBranding: PartnerBrandingNoticeDto | null;
    // True when the partner will be emailed a vendor link for this event. Show the offer line only with partnerBranding.
    vendorOffer?: boolean;
}
export interface PartnerPortalTotalDto {
    currency: string;
    accruedMinor: number;
    paidMinor: number;
}
export interface PartnerPortalResponseDto {
    name: string;
    eventsReferred: number;
    totals: PartnerPortalTotalDto[];
    // Null when the partner has no tiered schedule (2026-10-08).
    tierProgress: PartnerTierProgressDto | null;
    // Every tap on the partner's feed cards, across all events (2026-10-08).
    brandingClicks: number;
    // Across every event where the partner's account was a vendor (2026-10-29). Never null.
    reach: PartnerPortalReachDto;
    // The partner's feed card for the preview on their business page; null while branding is off. No link, no placement.
    cardPreview: PartnerBrandingDto | null;
}
// No titles or ids: the portal opens with the link alone (KAN-28).
export interface PartnerPortalReachEventDto {
    startAt: string | null; // null on a lite event without a date
    vendorType: PartnerRole;
    guests: number;
    // Pro item views plus post views.
    views: number;
}
export interface PartnerPortalReachDto {
    events: number;
    guests: number;
    proViews: number;
    postViewers: number;
    listTaps: number;
    // The 10 most recent, newest first.
    recent: PartnerPortalReachEventDto[];
}
// Counts only, nothing per event.
export interface PartnerTierProgressDto {
    activationsThisYear: number;
    // The rate the partner's next activation would earn.
    currentPercent: number;
    // Both null at the top tier.
    nextTierMinActivations: number | null;
    nextTierPercent: number | null;
}
// GET /api/me/business (spec 2026-11-01), for vendors and approved partners. Every vendor gets events, guests and
// listTaps; the other totals and trend come only for partners. content is absent for types without a Pro album.
// An approved partner with no vendor data gets partner: true, zeros and no content. 403 4039 for anyone else.
export interface BusinessOverviewDto {
    partner: boolean;
    // Show "Become a partner": false for partners, pending applicants, a dismissed prompt and accounts with no profile.
    showPartnerPrompt: boolean;
    // Absent when there is none (a partner without a role, say).
    vendorType?: PartnerRole;
    totals: {
        events: number;
        guests: number;
        listTaps: number;
        proViews?: number;
        postViewers?: number;
        cardTaps?: number;
    };
    // Six months, oldest first; month is YYYY-MM in Athens time.
    trend?: { month: string; views: number }[];
    content?: { proItems: number; sneakPeeks: number; proUsedBytes: number };
}
// GET /api/me/business/events, newest first. views only for partners; open is false once access ended.
export interface BusinessEventDto {
    eventId: string;
    title: string;
    startAt: string | null; // null on a lite event without a date
    vendorType: PartnerRole;
    guests: number;
    views?: number;
    open: boolean;
}
export type VendorContactTopic = 'QUESTION' | 'PROBLEM' | 'PARTNERSHIP' | 'OTHER';
export type VendorContactStatus = 'NEW' | 'ANSWERED';
// POST /api/me/business/messages. At most 2,000 characters; 5 a day.
export interface VendorContactRequestDto {
    topic: VendorContactTopic;
    message: string;
}
export interface VendorContactCreatedDto {
    id: string;
    createdAt: string;
}
// GET /api/admin/vendor-messages. userId is absent once the account is deleted.
export interface VendorContactMessageDto {
    id: string;
    userId?: string;
    businessName?: string;
    replyEmail: string;
    // False when the reply address was not confirmed by the sender.
    emailVerified: boolean;
    topic: VendorContactTopic;
    message: string;
    status: VendorContactStatus;
    createdAt: string;
    answeredAt?: string;
}
export type CollaboratorStatus = 'ACTIVE' | 'SUSPENDED';
export type CollaborationCodeStatus = 'ACTIVE' | 'DISABLED';
export type CollaborationEarningEntryType = 'ACCRUAL' | 'CLAWBACK';
export type CollaborationEarningStatus = 'ACCRUED' | 'PAID' | 'REVERSED';
export interface CollaboratorRequestDto {
    name: string;
    contactEmail: string;
    notes: string | null;
    status: CollaboratorStatus | null;
    // null = false on create, unchanged on update. 409 5190 when no founding spots are left.
    founding: boolean | null;
}
export interface CollaboratorResponseDto {
    id: string;
    name: string;
    contactEmail: string;
    status: CollaboratorStatus;
    founding: boolean;
    notes: string | null;
    // Same rows as GET …/earnings/totals, on list and detail. [] when never earned.
    earningsTotals: CollaborationEarningsTotalDto[];
    // Business details (2026-10-08), set via PUT …/business-details. All nullable.
    websiteUrl: string | null;
    contactPersonName: string | null;
    contactPhone: string | null; // E.164
    billingEmail: string | null; // null = invoices go to contactEmail
    legalName: string | null;
    countryCode: string | null; // VIES code: EL for Greece
    vatNumber: string | null; // without the country prefix
    taxOffice: string | null; // ΔΟΥ
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    viesStatus: ViesStatus | null; // null while no VAT number is set
    viesCheckedAt: string | null;
    viesName: string | null;
    viesAddress: string | null;
    payoutIban: string | null; // full IBAN, admin only
    payoutAccountHolder: string | null;
    // Column names still blocking a payout (5096); [] when the partner can be paid.
    missingPayoutFields: string[];
    // Tiered commission (2026-10-08), ascending; [] when each code's own rate applies.
    commissionTiers: CommissionTierDto[];
    // Activations counting toward a tier this calendar year (Athens time).
    activationsThisYear: number;
    // Feed branding (2026-10-08). Enabling needs every field below plus websiteUrl (5152).
    brandingEnabled: boolean;
    brandingEnabledAt: string | null;
    brandingDisplayName: string | null;
    brandingRole: PartnerRole | null;
    brandingTaglineEl: string | null;
    brandingTaglineEn: string | null;
    brandingServicesEl: string | null;
    brandingServicesEn: string | null;
    brandingLogoUrl: string | null; // presigned
    brandingCoverUrl: string | null; // presigned
    // What still blocks enabling, e.g. "tagline_en", "logo", "website_url"; [] when complete.
    missingBrandingFields: string[];
}
// PUT /api/admin/collaborators/{id}/business-details — a full replacement of these
// fields only; null or "" clears one. Never part of the PATCH name/email body.
export interface CollaboratorBusinessDetailsRequestDto {
    websiteUrl: string | null; // https only, max 500
    contactPersonName: string | null; // max 200
    contactPhone: string | null; // international format; spaces/dashes are stripped
    billingEmail: string | null;
    legalName: string | null; // max 200
    countryCode: string | null; // VIES code, EU only; set together with vatNumber
    vatNumber: string | null;
    taxOffice: string | null; // required when countryCode is EL
    addressLine1: string | null;
    addressLine2: string | null;
    city: string | null;
    postalCode: string | null;
    payoutIban: string | null; // checksum-validated, stored encrypted
    payoutAccountHolder: string | null; // max 140
}
// From the minActivations-th activation of the year, earn commissionPercent.
export interface CommissionTierDto {
    minActivations: number; // >= 1; the first tier must be 1
    commissionPercent: number; // 1-100; never lower than the tier below
}
// PUT /api/admin/collaborators/{id}/commission-tiers — replaces the whole schedule;
// tiers: [] removes it. Only later activations are affected.
export interface CommissionTiersRequestDto {
    tiers: CommissionTierDto[];
}
// Which events a code may be redeemed against. Keys and plan codes, never ids.
// An empty array means every event type / every plan, not none. On PATCH both
// replace the stored sets wholesale, so an edit must send the current values back.
export interface CodeRestrictionsDto {
    eventTypeKeys: string[];
    planTierCodes: string[];
}
export interface CollaborationCodeRequestDto extends CodeRestrictionsDto {
    code: string;
    label: string;
    discountPercent: number;
    commissionPercent: number;
    startsAt: string | null;
    endsAt: string | null;
    maxRedemptions: number | null;
}
export interface CollaborationCodePatchDto extends Omit<CollaborationCodeRequestDto, 'code'> {
    status: CollaborationCodeStatus;
}
export interface CollaborationCodeResponseDto extends CollaborationCodeRequestDto {
    id: string;
    collaboratorId: string;
    status: CollaborationCodeStatus;
    liveRedemptions: number;
}
export interface DiscountCodeRequestDto extends CodeRestrictionsDto {
    code: string;
    label: string;
    discountPercent: number;
    startsAt: string | null;
    endsAt: string | null;
    maxRedemptions: number | null;
}
export interface DiscountCodePatchDto extends Omit<DiscountCodeRequestDto, 'code'> {
    status: CollaborationCodeStatus;
}
export interface DiscountCodeResponseDto extends DiscountCodeRequestDto {
    id: string;
    status: CollaborationCodeStatus;
    liveRedemptions: number;
}
// What a code form offers and prices its warnings from (GET /api/admin/discount-codes/options): event types and
// event plans, archived ones too, cut down so marketing can read them without the plan admin.
export type DiscountCodePlanOption = Pick<
    PlanTierResponseDto,
    | 'code'
    | 'name'
    | 'scope'
    | 'eventTypeKey'
    | 'sortOrder'
    | 'isAssignable'
    | 'priceCurrency'
    | 'discountPercent'
    | 'discountStartsAt'
    | 'discountEndsAt'
> & { initialOptions: Pick<PlanTierResponseDto['initialOptions'][number], 'priceAmountMinor' | 'promoPriceAmountMinor' | 'active'>[] };
export interface DiscountCodeOptionsDto {
    eventTypes: Pick<PlatformEventTypeResponseDto, 'eventTypeKey' | 'name' | 'sortOrder'>[];
    plans: DiscountCodePlanOption[];
}
export interface LinkDiscountCodeRequestDto {
    discountCodeId: string;
    commissionPercent: number;
}
export interface CollaborationEarningResponseDto {
    id: string;
    eventId: string;
    // Null once the event is purged; eventId survives it.
    eventTitle: string | null;
    orderId: string;
    codeId: string;
    entryType: CollaborationEarningEntryType;
    amountMinor: number;
    currency: string;
    commissionPercent: number;
    basisAmountMinor: number;
    status: CollaborationEarningStatus;
    accruedAt: string;
    paidAt: string | null;
    payoutReference: string | null;
    // Which activation of the year chose a tiered partner's rate; null when untiered and on clawbacks.
    activationNumber: number | null;
}
export interface CollaborationEarningsTotalDto {
    currency: string;
    accruedMinor: number;
    paidMinor: number;
}
export interface MarkCollaborationEarningsPaidRequestDto {
    earningIds: string[];
    payoutReference: string;
}
export interface VoidCollaborationRedemptionRequestDto {
    reason: string;
}
// POST /api/events/{eventId}/upgrade-checkout — host, ACTIVE only (billing-fe-guide §7d).
// The date and place an upgrade gives an event that has none (lite-events-without-date-fe-integration.md §5).
// The server fills the end when it is left out. The place only when requirements.needsVenue asks for it.
export interface EventDetailsRequestDto {
    startAt: string;
    endAt?: string;
    timezone: string;
    locationName?: string;
    locationAddress?: string;
    mapsUrl?: string;
}
export interface UpgradeCheckoutRequestDto extends WithdrawalConsentDto {
    attribution?: CheckoutAttributionDto;
    adTracking?: AdTrackingDto;
    planTierCode: PlanTierCode;
    // Required since 2026-09-23: one of that plan's options[].coverageOptionId.
    coverageOptionId: string;
    // Needed when the option's requirements.needsSchedule is true and the event has no date (400 3133 without
    // them), with the place only when needsVenue is too; ignored otherwise. They reach the event only when the
    // payment settles.
    details?: EventDetailsRequestDto;
}
// POST /api/events/{eventId}/extension-checkout — primary host, ACTIVE only
// (coverage-options-and-extensions-fe-integration.md §11). Never discounted.
// The consent fields may be omitted only by a VIES-confirmed business buyer.
export interface ExtensionCheckoutRequestDto {
    // One of GET extension-options' coverageOptionId.
    coverageOptionId: string;
    requestsImmediateStart?: boolean;
    acknowledgesWithdrawalTerms?: boolean;
    termsVersion: string;
    adTracking?: AdTrackingDto;
}
// GET /api/events/{eventId}/extension-options — every extension the event's plan
// sells, priced as the checkout would charge it now. Empty: the plan sells none.
export interface ExtensionOptionResponseDto {
    coverageOptionId: string;
    months: number;
    // The option's list price: never discounted.
    amountMinor: number;
    currency: string;
    // Where coverage would end if this settled now. An estimate: the real span is
    // fixed when the payment settles.
    resultingCoverageEndsAt: string;
    // Exactly what the checkout will pin: one COVERAGE_EXTENSION item.
    breakdown: PriceBreakdown;
}

// --- Price breakdown (withdrawal compliance phase 4, 2026-09-24) ---
// Every field is always sent; nullable ones are sent as null, never left out.
export type BuyerType = 'CONSUMER' | 'BUSINESS';
export type PriceItemCode = 'ACTIVATION' | 'EVENT_DAY' | 'COVERAGE' | 'ADDON' | 'STORAGE_PACK' | 'COVERAGE_EXTENSION';
export type WithdrawalRule = 'RETAINED_ONCE_STARTED' | 'RETAINED_ONCE_PERFORMED' | 'PRO_RATA_BY_TIME' | 'BUSINESS_NO_RIGHT';
export type DiscountSource = 'PLAN_PROMOTION' | 'CODE';

export interface PriceBreakdown {
    kind: OrderKind;
    currency: string;
    buyerType: BuyerType;
    coverage: PriceBreakdownCoverage;
    items: PriceBreakdownItem[];
    discounts: PriceBreakdownDiscount[];
    // Percentage discounts only (may carry decimals); a promo price is not counted here.
    combinedDiscountPercent: number;
    discountCapPercent: number;
    capApplied: boolean;
    listTotalMinor: number;
    discountTotalMinor: number;
    totalMinor: number;
    vat: PriceBreakdownVat;
    termsVersion: string;
    withdrawal: PriceBreakdownWithdrawal;
}
export interface PriceBreakdownCoverage {
    optionId: string;
    months: number | null;
    monthsAdded: number | null;
    endsAt: string | null;
    endsAtProjected: boolean;
}
export interface PriceBreakdownItem {
    code: PriceItemCode;
    labelKey: string;
    name: string;
    listMinor: number;
    discountMinor: number;
    priceMinor: number;
    withdrawal: WithdrawalRule;
    performedAt: string | null;
    months: number | null;
    monthsAdded: number | null;
    paidServiceCode: string | null;
    planTierCode: string | null;
    storageBytes: number | null;
}
export interface PriceBreakdownDiscount {
    source: DiscountSource;
    label: string | null;
    // null for a duration's promo price, which is an amount (amountMinor) rather than a percentage.
    percent: number | null;
    // What a promo price took off the plan line; null (or absent, before V156) for a percentage.
    amountMinor?: number | null;
    // The discount campaign this plan promotion is; absent or null otherwise (guestwall-be V243, KAN-127).
    campaignId?: string | null;
}
export interface PriceBreakdownVat {
    included: boolean;
    note: string;
}
export interface PriceBreakdownWithdrawal {
    available: boolean;
    windowDays: number;
    windowClosesAt: string | null;
}

// One duration a paid event can move to on the target plan: at least as long as
// the event's own, and dearer than it.
export interface UpgradeCoverageOptionDto {
    coverageOptionId: string;
    months: number;
    // How far the upgrade moves coverageEndsAt; 0 for a same-length upgrade.
    monthsAdded: number;
    // Undiscounted gap between the two durations' prices. Strike-through display only.
    gapAmountMinor: number;
    // What upgrade-checkout will actually charge for this duration.
    payableAmountMinor: number;
    // What upgrade-checkout would pin for this duration (2026-09-24).
    breakdown: PriceBreakdown;
}
// GET /api/events/{eventId}/upgrade-options — one entry per target plan since
// 2026-09-23. options is never empty; a plan with no eligible duration is left out.
export interface UpgradeOptionResponseDto {
    planTierCode: PlanTierCode;
    planTierName: string;
    currency: string;
    options: UpgradeCoverageOptionDto[];
    // The target plan's own promotion — the only discount an upgrade gets since
    // 2026-09-22 (a discount code prices the activation only). Sent as null, not
    // left out, when the target has no live percent. An option with a promo price
    // ignores it; read each option's breakdown for what it actually takes off.
    discountPercent: number | null;
    // Set whenever the promotion takes something off a listed option (percent or
    // promo price); null otherwise, and for a promotion set up without a label.
    discountLabel: string | null;
    // What moving to this plan asks of the event (event-capabilities-fe-integration.md §3).
    requirements: PlanRequirementsDto;
}
export type OrderKind = 'ACTIVATION' | 'UPGRADE' | 'STORAGE_PACK' | 'EXTENSION' | 'MODULE_UNLOCK';
// REFUNDED: the order was paid and the money went back (a withdrawal or a lost dispute).
export type OrderStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED';

export interface OrderSummaryDto {
    id: string;
    kind: OrderKind;
    status: OrderStatus;
    amountMinor: number | null;
    addonAmountMinor: number | null;
    currency: string | null;
    paidAt: string | null;
    createdAt: string;
    // Added 2026-09-18 — the three-line withdrawal split (billing-fe-guide.md §8/§9),
    // summing to amountMinor. Present on every order kind but only meaningful on
    // ACTIVATION/UPGRADE.
    setupAmountMinor: number | null;
    eventDayAmountMinor: number | null;
    hostingAmountMinor: number | null;
    // Added 2026-09-23: the months of coverage this order bought (null when it
    // bought none), and on an UPGRADE how far it moved coverageEndsAt.
    coverageMonths: number | null;
    coverageMonthsAdded: number | null;
    // Added 2026-09-24: the span this order's coverage covers. On an EXTENSION,
    // the months it bought. Null on a storage pack, an unpaid order, or one that
    // applied nothing. The event's live end is its own coverageEndsAt, not these.
    coverageStartsAt: string | null;
    coverageEndsAt: string | null;
    // Added 2026-09-24: hide "Withdraw" on BUSINESS orders.
    buyerType: BuyerType;
    // 2026-09-24: pinned when the checkout opened; null on orders from before it.
    // While PAID, withdrawal.windowClosesAt is filled for a consumer order.
    breakdown: PriceBreakdown | null;
    // Added 2026-09-27: whether the host reading this paid for the order. On a gift
    // event, false means the amounts, splits and breakdown are null: show "Gift"
    // and no Withdraw. Only null on internal views.
    paidByCaller: boolean | null;
    // Added 2026-10-10: whether this is the first order the reading host ever
    // paid, on any event. Null unless they paid this order and it is paid.
    firstPurchase: boolean | null;
}
export interface EventAddonDto {
    code: string;
    name: string;
    // What this cost when bought. Null on a gift event unless the caller paid
    // the order that bought it (2026-09-27).
    priceAmountMinor: number | null;
    billingPeriod: BillingPeriod;
    activatedAt: string;
}

export interface EventAddonRequestDto {
    paidServiceCode: string;
}
// The code the event's activation was priced with. A record of that purchase,
// not a standing rate — no upgrade or storage pack reads it. Carries the label
// the code's owner chose, never the raw code or who the partner is.
export interface DiscountSummaryDto {
    label: string;
    // Snapshot at redemption, not the code's current rate.
    discountPercent: number | null;
    appliedAt: string;
}
export interface EventBillingResponseDto {
    eventStatus: EventStatus;
    planTierCode: string;
    planTierName: string;
    // The duration the event is on (added 2026-09-23). The event response
    // doesn't carry it, so this is where a draft's picker reads it from.
    coverageOptionId: string;
    coverageMonths: number;
    orders: OrderSummaryDto[];
    addons: EventAddonDto[];
    discount: DiscountSummaryDto | null;
    // When the media above the storage limit will be deleted after a withdrawal
    // or lost chargeback lowered the limit. Null when nothing is scheduled.
    storageTrimDueAt: string | null;
    // The event's own plan, also when it is hidden or archived: GET /api/config leaves those out. Missing from an
    // older backend. Read it through eventOwnPlan.
    plan?: PlanTierResponseDto | null;
}

// --- Withdrawal (billing-fe-guide.md §9) — replaces the old admin-approved refund flow ---

export type WithdrawalStatus = 'REFUSED' | 'HELD' | 'REFUNDED' | 'WITHHELD';
// 'PENDING' | 'APPROVED' | 'REJECTED' also exist on legacy rows migrated before this
// flow shipped; treat any status outside the four above as read-only history, never
// producible by a new request.

// PRO_RATA_BY_TIME (2026-09-23): a consented storage pack or coverage extension,
// kept pro rata by time only.
export type RefundBasis = 'CONSENTED_PRO_RATA' | 'NO_CONSENT_FULL_REFUND' | 'PRO_RATA_BY_TIME';

// EVENT withdraws the whole event and deletes it; ORDER withdraws one order and the event stays.
export type WithdrawalScope = 'EVENT' | 'ORDER';

export interface WithdrawalRefusal {
    code: string;
    message: string; // show verbatim
    detail: string | null;
}

export interface WithdrawalLine {
    orderId: string;
    orderKind: OrderKind;
    // This order's own window (2026-09-23).
    windowClosesAt: string | null;
    basis: RefundBasis;
    hostingStart: string | null;
    hostingEnd: string | null;
    usedSeconds: number | null;
    totalSeconds: number | null;
    eventPerformed: boolean;
    // A reviewer, or the evidence rule, kept the event-day share. Always false on a preview.
    keepEventDay: boolean;
    // 0 on a released line whose order had already been refunded another way (a chargeback).
    refundMinor: number;
    providerRefunded: boolean;
    components: Record<string, unknown>; // display-only breakdown; shape not enumerated by the guide
    // Added 2026-09-24: BUSINESS on a newer business upgrade taken along by a consumer upgrade.
    buyerType: BuyerType;
}

// An order an EVENT withdrawal leaves unrefunded because it was bought as a business (2026-09-24).
export interface WithdrawalExcludedOrderDto {
    orderId: string;
    orderKind: OrderKind;
    amountMinor: number;
    currency: string;
    reason: 'BUSINESS_PURCHASE';
}

// Where an ORDER withdrawal leaves the event's storage (2026-09-23).
export interface WithdrawalStorageAfterDto {
    newLimitBytes: number | null; // null = unlimited
    usageBytes: number;
    overLimitBytes: number; // 0 when it fits
    // When the newest media above the new limit would be deleted. Null when nothing is over.
    trimDueAt: string | null;
}

// POST /api/events/{eventId}/quote (2026-09-24) — prices an activation or a
// storage pack before checkout; answers a PriceBreakdown. Read-only.
export interface QuoteRequestDto {
    kind: 'ACTIVATION' | 'STORAGE_PACK' | 'MODULE_UNLOCK';
    // Required for STORAGE_PACK, refused for ACTIVATION.
    paidServiceCode?: string;
    // Required for MODULE_UNLOCK (KAN-82): the feature add-ons bought together.
    paidServiceCodes?: string[];
}

// GET /api/legal/withdrawal-terms(/{version})?locale=en|el — public (2026-09-24).
export interface WithdrawalTermsDto {
    version: string;
    locale: string; // the locale actually served
    withdrawalInformation: string; // Markdown
    modelForm: string; // Markdown
}

// GET /api/legal/community-guidelines[/{version}] — public.
export interface CommunityGuidelinesDto {
    version: string;
    locale: string; // the locale actually served
    markdown: string;
}

// GET /api/legal/documents/{document}[/{version}]: the Terms of Use, Privacy Policy, Cookie Policy or Contact page.
export type LegalDocumentSlug = 'terms' | 'privacy' | 'cookies' | 'contact';

export interface LegalDocumentDto {
    document: LegalDocumentSlug;
    version: string;
    locale: string; // the locale actually served
    markdown: string;
}

// POST /api/me/guidelines-acceptance → 204.
export interface GuidelinesAcceptanceRequestDto {
    version: string;
}

// POST /api/me/terms-acceptance → 204. Stale version → 3043.
export interface TermsAcceptanceRequestDto {
    version: string;
    adultConfirmed: true;
}

// GET /api/events/{eventId}/withdrawal-preview — host. Nothing persisted; safe to
// call/poll any time the withdrawal screen is open.
export interface WithdrawalPreviewResponseDto {
    eligible: boolean;
    refusals: WithdrawalRefusal[];
    // The first instant withdrawal is no longer possible: the end of the 14th day
    // after payment, Athens time (end of Monday when that day is a weekend).
    // Null, like currency, when there is no settled activation.
    windowClosesAt: string | null;
    totalRefundMinor: number;
    currency: string | null;
    lines: WithdrawalLine[];
    // True when the event's startAt was moved after payment, which forces a HELD
    // outcome. False promises nothing: other, undisclosed reasons can hold a request.
    scheduleMovedAfterPayment: boolean;
    // Guests used the event so much before its date that it may count as held: the request is HELD and the refund may come
    // out smaller than totalRefundMinor. Missing from an older backend.
    usedBeforeDate?: boolean;
    // Added 2026-09-23. EVENT from /withdrawal-preview, ORDER from /orders/{orderId}/withdrawal-preview.
    scope: WithdrawalScope;
    // The order the request would name: the activation (null when none is PAID), or the order in the path.
    orderId: string | null;
    // True only for a storage pack or extension in automatic mode: refunded straight away.
    // False promises nothing, so say nothing about timing.
    instant: boolean;
    // ORDER only: where the withdrawal leaves the event's storage. Null otherwise and on a refusal.
    storageAfter: WithdrawalStorageAfterDto | null;
    // EVENT only (2026-09-24): business-bought orders this withdrawal leaves unrefunded.
    excludedOrders: WithdrawalExcludedOrderDto[];
    // Opaque proof the host saw this preview (2026-09-28). Always present, refusals
    // included. Send it back on the withdrawal POST; valid for 10 minutes.
    confirmationToken: string;
}

// POST /api/events/{eventId}/withdrawals — host. 201 with this shape when the
// outcome is REFUNDED or HELD; a REFUSED outcome is instead a 409
// WITHDRAWAL_REFUSED with the standard error envelope, NOT this shape — read
// structured refusal reasons from WithdrawalPreviewResponseDto instead.
export interface WithdrawalResponseDto {
    id: string;
    eventId: string;
    scope: WithdrawalScope;
    // The activation for EVENT, the target for ORDER. Null on an EVENT request
    // refused for having no PAID activation.
    orderId: string | null;
    status: WithdrawalStatus;
    reason: string | null;
    createdAt: string;
    decidedAt: string | null;
    decisionNote: string | null;
    holdUntil: string | null;
    totalRefundMinor: number | null;
    currency: string | null;
    refusals: WithdrawalRefusal[];
    lines: WithdrawalLine[];
    // As they stood when the request was filed (2026-09-24). Empty otherwise.
    excludedOrders: WithdrawalExcludedOrderDto[];
}

export interface WithdrawalRequestDto {
    reason?: string; // max 1000 chars, optional
    // The confirmationToken of the exact preview the host confirmed (required, 2026-09-28).
    // 400 5094 when missing or not from this preview; 409 5095 when expired or the refund changed.
    confirmationToken: string;
}

// --- Admin withdrawal operations (billing-fe-guide §9/§13) ---

export interface WithdrawalFraudSignalDto {
    code: string;
    fired: boolean;
    observed: string | null;
    threshold: string | null;
}

// GET /api/admin/withdrawals — admin. The facts sheet behind each HELD request.
export interface WithdrawalAdminDto {
    request: WithdrawalResponseDto;
    usageFacts: Record<string, unknown> | null; // display-only; null on a storage-pack request (never screened)
    fraudSignals: WithdrawalFraudSignalDto[]; // every signal evaluated, fired or not — show them all
    recommendation: string; // generated plain text: blank-line-separated sections, each opened by an upper-case heading
}

// POST /api/admin/withdrawals/{id}/release — admin. The body is optional; without it
// the request is refunded as computed. keepEventDay: true keeps the event-day share
// (409 WITHDRAWAL_KEEP_EVENT_DAY_NOT_DUE unless the date paid for had passed when the
// host withdrew) and then needs a note. The note is shown to the host.
export interface WithdrawalReleaseDto {
    keepEventDay: boolean;
    note?: string; // max 1000 chars
}

// --- Admin orders (docs/fe-guides/admin-orders-fe-integration.md, 2026-10-02) ---

export type RefundSource = 'WITHDRAWAL' | 'UNAPPLIED' | 'PROVIDER';
export type PaymentProviderKey = 'STRIPE' | 'MANUAL';
// Legacy rows migrated before the withdrawal flow can still carry these.
export type AdminOrderWithdrawalStatus = WithdrawalStatus | 'PENDING' | 'APPROVED' | 'REJECTED';

// GET /api/admin/orders — admin. Page<AdminOrderSummaryDto>, newest first.
export interface AdminOrderSummaryDto {
    id: string;
    createdAt: string;
    paidAt: string | null;
    status: OrderStatus;
    kind: OrderKind;
    planCode: string | null;
    eventId: string; // whether or not the event still exists
    eventTitle: string | null;
    eventPurged: boolean;
    // Null when the account was deleted; a business keeps its legal name.
    buyerId: string | null;
    buyerName: string | null;
    buyerEmail: string | null;
    buyerType: BuyerType;
    amountMinor: number;
    currency: string;
    provider: PaymentProviderKey;
    comp: boolean; // settled by an admin, no money taken
    disputeOpen: boolean;
    refundedAt: string | null;
    // Null when not refunded or refunded before 2026-10-02. 0 = reversed, nothing sent back.
    refundedAmountMinor: number | null;
    refundSource: RefundSource | null;
}

export interface CheckoutLine {
    name: string;
    description: string | null;
    amountMinor: number;
}

export interface AdminOrderWithdrawalDto {
    id: string;
    scope: WithdrawalScope;
    status: AdminOrderWithdrawalStatus;
    createdAt: string;
    decidedAt: string | null;
    reason: string | null;
    decisionNote: string | null;
    totalRefundMinor: number | null;
    // This order's line of the request; null when the request never priced it.
    line: { basis: RefundBasis; refundMinor: number; providerRefunded: boolean; eventPerformed: boolean } | null;
}

export interface AdminOrderCommissionDto {
    id: string;
    collaboratorName: string;
    entryType: CollaborationEarningEntryType;
    amountMinor: number;
    currency: string;
    commissionPercent: number | null;
    status: CollaborationEarningStatus;
    createdAt: string;
    paidAt: string | null;
}

// GET /api/admin/orders/{orderId} — admin, read-only. 404 RESOURCE_NOT_FOUND.
// One rate Stripe Tax applied to an order. Only amountMinor is always set.
export interface AdminOrderTaxLine {
    amountMinor: number;
    taxableAmountMinor: number | null;
    ratePercent: number | null; // e.g. 24 for 24%
    country: string | null; // ISO alpha-2, upper case
    jurisdiction: string | null;
    taxType: string | null; // vat, sales_tax, …
    taxabilityReason: string | null; // Stripe's code (standard_rated, reverse_charge, …); not a closed set
    inclusive: boolean | null;
}

export interface AdminOrderDetailDto {
    summary: AdminOrderSummaryDto;
    buyer: {
        userId: string | null;
        name: string | null;
        email: string | null;
        buyerType: BuyerType;
        // Frozen at checkout (legalName, countryCode, vatNumber, addressLine1/2, city, postalCode,
        // viesStatus, …). Null for a consumer.
        businessSnapshot: Record<string, string> | null;
        providerCustomerId: string | null;
    };
    pricing: {
        amountMinor: number;
        currency: string;
        addonAmountMinor: number | null;
        setupAmountMinor: number | null;
        eventDayAmountMinor: number | null;
        hostingAmountMinor: number | null;
        taxAmountMinor: number | null; // null when the provider computed no tax
        // Stripe Tax's per-rate breakdown of taxAmountMinor, in order. Empty when no tax was added,
        // or briefly after payment while it is fetched.
        taxLines: AdminOrderTaxLine[];
        discountLabel: string | null;
        checkoutDescription: string | null;
        checkoutFooterMessage: string | null;
        // Both null on orders older than the breakdown.
        priceBreakdown: PriceBreakdown | null;
        checkoutLines: CheckoutLine[] | null;
    };
    coverage: {
        planCode: string | null;
        paidServiceCode: string | null; // the storage pack bought
        coverageOptionId: string | null;
        upgradeFromOptionId: string | null;
        coverageMonths: number | null;
        coverageMonthsAdded: number | null;
        coverageStartsAt: string | null;
        coverageEndsAt: string | null;
    };
    payment: {
        provider: PaymentProviderKey;
        providerSessionId: string | null;
        providerPaymentId: string | null;
        billingCountry: string | null;
        cardCountry: string | null;
        cardFingerprint: string | null;
        riskLevel: string | null;
        disputedAt: string | null;
        disputeClosedAt: string | null;
        receiptNumber: string | null; // null until Stripe has emailed the receipt
        receiptUrl: string | null; // Stripe's hosted receipt: proof of payment, not an invoice
    };
    refund: { refundedAt: string; amountMinor: number | null; source: RefundSource | null; providerRefundId: string | null } | null;
    consent: { termsVersion: string | null; immediateStartAt: string | null; acknowledgedAt: string | null };
    settledBy: { userId: string; name: string | null; email: string } | null;
    withdrawals: AdminOrderWithdrawalDto[]; // oldest first
    commissions: AdminOrderCommissionDto[]; // oldest first
}

export interface PlatformMetricsResponseDto {
    totalUsers: number;
    activeUsers: number;
    usersByAccountPlan: Record<string, number>;
    totalEvents: number;
    activeEvents: number;
    eventsByStatus: Record<string, number>;
    eventsByPlanTier: Record<string, number>;
    storage: PlatformStorageMetricsDto;
    newsletter: PlatformNewsletterMetricsDto;
}

/**
 * GET /api/admin/metrics/funnel?since=&until= — the account conversion funnel. Added 2026-09-29.
 * Counts only; nothing identifies an account. Both params optional ISO-8601; omit both for all time.
 * `until` is exclusive.
 *
 * Two windows: account sections (funnel, stuck, activity, timeToConvert, guestToHost, accounts)
 * cover accounts that SIGNED UP in the range, followed to today; paidEvents and revenue cover
 * orders PAID / refunds DECIDED in the range. An "account" excludes admins and guest users.
 * See admin-funnel-metrics-fe-integration.md (next to this file in both repos) for each definition.
 */
export interface FunnelMetricsResponseDto {
    since: string | null;
    until: string | null;
    generatedAt: string;
    funnel: {
        signedUp: number;
        emailVerified: number;
        /** Primary host of ≥1 event (drafts and soft-deleted events count). */
        createdEvent: number;
        /** THE HEADLINE. Paid via the provider, amount > 0, not refunded, for ≥1 event activation. */
        paidHost: number;
        repeatPaidHost: number;
        /** Hosts an event with ≥1 guest AND ≥1 upload. Shown beside paidHost, not a subset of it. */
        engagedHost: number;
        /** Went live only via admin settlement / €0 order (bank transfer and comp look the same). */
        adminSettledHost: number;
    };
    /** ACTIVE accounts only. abandonedCheckout ⊂ eventNeverPaid. */
    stuck: {
        unverifiedOver7Days: number;
        verifiedNoEvent: number;
        eventNeverPaid: number;
        abandonedCheckout: number;
        paidNotEngaged: number;
    };
    /** From last_active_at (sign-in / token refresh, 1-day resolution, recorded from 2026-09-29). */
    activity: {
        activeLast7Days: number;
        activeLast30Days: number;
        inactiveOver30Days: number;
        /** No sign-in since tracking began — not the same as inactive. */
        neverRecorded: number;
    };
    /** Medians in hours; null when nobody reached the step. firstEventToPaid can be negative. */
    timeToConvert: {
        medianHoursToVerify: number | null;
        medianHoursToFirstEvent: number | null;
        medianHoursFirstEventToPaid: number | null;
    };
    /** Accounts that joined someone else's event as a linked guest before hosting their own. */
    guestToHost: {
        attendedFirst: number;
        thenHosted: number;
        thenPaid: number;
    };
    accounts: {
        /** Keyed by AuthProvider: LOCAL | OAUTH | INVITE. Missing key = 0. */
        signedUpByProvider: Record<string, number>;
        /** Keyed by locale, e.g. 'en', 'el'. */
        byLocale: Record<string, number>;
        suspended: number;
        deleted: number;
    };
    /** Events whose provider-paid activation settled in the range. */
    paidEvents: {
        count: number;
        /** endAt has passed — only then is "no uploads" meaningful. */
        ended: number;
        endedWithoutUploads: number;
        endedWithoutGuests: number;
        /** Over ENDED paid events only (changed 2026-09-29); null when `ended` is 0. */
        medianGuests: number | null;
        /** Over ENDED paid events only (changed 2026-09-29); null when `ended` is 0. */
        medianUploads: number | null;
        withUpgrade: number;
        withStoragePack: number;
        withExtension: number;
    };
    revenue: {
        /** One entry per currency with sales or refunds in the range. */
        totals: {
            currency: string;
            /** Paid orders, later-refunded ones included. */
            grossMinor: number;
            /** Refunds decided in the range, partial ones included. */
            refundedMinor: number;
            netMinor: number;
            payingAccounts: number;
            netPerPayingAccountMinor: number;
        }[];
        byKind: {
            currency: string;
            /** OrderKind: ACTIVATION | UPGRADE | STORAGE_PACK | EXTENSION | MODULE_UNLOCK */
            kind: string;
            orders: number;
            amountMinor: number;
        }[];
        refunds: number;
        adminSettledOrders: number;
        /** Keyed by BuyerType: CONSUMER | BUSINESS. */
        ordersByBuyerType: Record<string, number>;
        discountRedemptions: number;
        partnerRedemptions: number;
    };
}

/** GET /api/admin/metrics/funnel/cohorts?weeks=12 (1..104). Oldest first, every week present. */
export interface FunnelCohortDto {
    /** Monday 00:00 UTC. */
    weekStart: string;
    signedUp: number;
    emailVerified: number;
    createdEvent: number;
    paidHost: number;
    engagedHost: number;
}

export type SignupChannel = 'INVITE' | 'GIFT' | 'ADS' | 'SOCIAL' | 'EMAIL' | 'PARTNER' | 'SEARCH' | 'OTHER_SITE' | 'DIRECT' | 'UNKNOWN';

/**
 * GET /api/admin/metrics/funnel/channels: accounts that signed up in the range, per channel. Revenue is
 * provider-settled orders of any kind, all time, in minor units per currency.
 */
export interface FunnelChannelRowDto {
    channel: SignupChannel;
    signedUp: number;
    createdEvent: number;
    paidHost: number;
    revenueMinorByCurrency: Record<string, number>;
}

// One of a campaign's links, made by Add links. Spring stores the UTM values trimmed and lowercased,
// one link per (source, medium, campaign).
export interface CampaignLinkDto {
    id: string;
    name: string;
    destinationPath: string;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    createdAt: string;
    // On links made as a set: the set's name, and the anchor added after the query.
    linkGroup?: string | null;
    destinationAnchor?: string | null;
    // The readable code in the link's short address, /c/{shortCode}.
    shortCode: string;
    // The campaign the link belongs to. Every link has one.
    campaignId: string;
}

// GET /api/public/campaign-links/{shortCode}: what a short address needs to build the full URL.
export type CampaignLinkTargetDto = Pick<CampaignLinkDto, 'destinationPath' | 'destinationAnchor' | 'utmSource' | 'utmMedium' | 'utmCampaign'>;

export type CampaignLinkLanguage = 'en' | 'el';

// GET /api/admin/campaigns and /api/admin/campaigns/{id}. A campaign owns its links and at most one
// discount. Its status is worked out by Spring: from the discount when it has one, else from its dates.
export type CampaignStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'ARCHIVED';

// One period's numbers for a campaign, a link or every campaign. Revenue is what the period's sales
// paid; null for a MARKETING caller.
export interface CampaignCountsDto {
    visits: number;
    visitors: number;
    createClicks: number;
    plansClicks: number;
    planPicks: number;
    signedUp: number;
    createdEvent: number;
    paidHost: number;
    sales: number;
    salesRevenueMinorByCurrency: Record<string, number> | null;
}

export interface CampaignDiscountViewDto {
    id: string;
    percent: number;
    label: string | null;
    startsAt: string;
    endsAt: string;
    // When the discount was stopped; null when it wasn't, or was stopped before this was recorded.
    stoppedAt: string | null;
    status: SiteNoticeStatus;
}

// Its dates are the discount's when it has one.
export interface CampaignDto {
    id: string;
    name: string;
    linkName: string;
    status: CampaignStatus;
    startsAt: string | null;
    endsAt: string | null;
    archivedAt: string | null;
    discount: CampaignDiscountViewDto | null;
    linkCount: number;
    createdAt: string;
}

// Visitors on one Athens day, date as YYYY-MM-DD.
export interface CampaignDayDto {
    date: string;
    visitors: number;
}

// previous is null for all time.
export interface CampaignListItemDto {
    campaign: CampaignDto;
    current: CampaignCountsDto;
    previous: CampaignCountsDto | null;
    daily: CampaignDayDto[];
}

// Every campaign added up, then each one. The previous period and its numbers are null for all time.
export interface CampaignListDto {
    previousSince: string | null;
    previousUntil: string | null;
    current: CampaignCountsDto;
    previous: CampaignCountsDto | null;
    items: CampaignListItemDto[];
}

export interface CampaignLinkStatsDto {
    link: CampaignLinkDto;
    counts: CampaignCountsDto;
}

// One campaign. deletable: no visit ever, and no discount that has started or been stopped.
export interface CampaignDetailDto {
    campaign: CampaignDto;
    deletable: boolean;
    previousSince: string | null;
    previousUntil: string | null;
    current: CampaignCountsDto;
    previous: CampaignCountsDto | null;
    daily: CampaignDayDto[];
    previousDaily: CampaignDayDto[];
    links: CampaignLinkStatsDto[];
    devices: { device: VisitorDevice; visits: number }[];
    languages: { language: VisitorLanguage; visits: number }[];
    pages: { page: string | null; visits: number }[];
}

// Spring's CampaignPlacement: what a link is for. Source, medium and format follow from it.
export type CampaignPlacement =
    | 'INSTAGRAM_POST'
    | 'INSTAGRAM_STORY'
    | 'FACEBOOK_POST'
    | 'TIKTOK_POST'
    | 'INSTAGRAM_POST_AD'
    | 'INSTAGRAM_STORY_AD'
    | 'FACEBOOK_POST_AD'
    | 'TIKTOK_POST_AD'
    | 'GOOGLE_ADS'
    | 'PINTEREST'
    | 'YOUTUBE'
    | 'LINKEDIN'
    | 'EMAIL'
    | 'PARTNER'
    | 'PRINTED_QR'
    | 'OTHER';

// POST /api/admin/campaigns/{id}/links. No pageKey means each language's home page, plans section;
// with one, pagePaths gives that page's path per language. partnerName is for PARTNER, utmSource and
// utmMedium for OTHER, each as a utm value.
export interface CampaignLinksRequestDto {
    placements: CampaignPlacement[];
    languages: CampaignLinkLanguage[];
    pageKey: string | null;
    pagePaths: Partial<Record<CampaignLinkLanguage, string>> | null;
    partnerName: string | null;
    utmSource: string | null;
    utmMedium: string | null;
}

export interface CampaignDiscountRequestDto {
    percent: number;
    label: string | null;
}

// POST and PATCH /api/admin/campaigns. With a discount the dates are the discount's and the end is
// required. links is for create only.
export interface CampaignRequestDto {
    name: string;
    linkName: string;
    startsAt: string | null;
    endsAt: string | null;
    discount: CampaignDiscountRequestDto | null;
    links: CampaignLinksRequestDto | null;
}

// POST /api/public/campaign-visits. Spring always answers 204.
export type CampaignVisitKind = 'VISIT' | 'CREATE' | 'PLANS' | 'PLAN';

export interface CampaignVisitRequestDto {
    kind: CampaignVisitKind;
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    language: VisitorLanguage;
    page: string;
}

// POST /api/public/invitation-visits. The join link's token, or the event for a signed-in member. Always 204.
export type InvitationVisitRequestDto = { token: string } | { eventId: string };

// GET /api/events/{eventId}/invitation-visits, hosts only: each visitor counts once a day, hosts never.
export interface InvitationVisitsDto {
    visits: number;
}

// POST /api/public/link-clicks. A click on one of our links between public pages.
export type LinkClickTarget = 'QR_WEDDING';
export type LinkClickPlacement = 'footer' | 'faq' | 'hero' | 'why';

export interface LinkClickRequestDto {
    target: LinkClickTarget;
    placement: LinkClickPlacement;
    page: string;
    language: VisitorLanguage;
}

// GET /api/admin/metrics/link-clicks. Visitors who clicked, each counted once a day per link, page and placement.
export interface LinkClickRowDto {
    target: LinkClickTarget;
    page: string;
    placement: string;
    clicks: number;
}

// GET /api/admin/metrics/visitors. Google Analytics numbers for the public pages over a range.
export type VisitorLanguage = 'el' | 'en';
export type VisitorDevice = 'PHONE' | 'DESKTOP' | 'TABLET';
export type VisitorClickEvent = 'create' | 'plans' | 'demo' | 'login' | 'nav';

export interface VisitorMetricsDto {
    // False when Google Analytics isn't set up on this server; everything else is empty.
    configured: boolean;
    since: string | null;
    until: string | null;
    updatedAt: string | null;
    visitors: number;
    visits: number;
    signups: number;
    daily: { date: string; visitors: number; visits: number }[];
    channels: { channel: SignupChannel; visits: number; signups: number }[];
    // A null page is all the pages outside the top ten.
    pages: { page: string | null; visits: number }[];
    languages: { language: VisitorLanguage; visits: number }[];
    devices: { device: VisitorDevice; visits: number }[];
    landing: {
        sections: { section: string; visitors: number }[];
        clicks: { event: VisitorClickEvent; placement: string; count: number }[];
        plans: { plan: string; count: number }[];
        faq: { question: number; count: number }[];
    };
}

// Where an account came from. Only on the admin user endpoints; null on /api/me.
export interface SignupSourceDto {
    channel: SignupChannel;
    utmSource: string | null;
    utmMedium: string | null;
    utmCampaign: string | null;
    adClick: boolean | null;
    referrerHost: string | null;
    landingPage: string | null;
}

// --- Module usage (docs/module-usage-be-spec.md) ---

/** The modules the usage dashboard reports on. `qr_links` is not a plan module: its base is every event in scope. */
export type ModuleUsageModuleKey = 'posts' | 'gallery' | 'stories' | 'rsvp' | 'playlist' | 'schedule' | 'wishbook' | 'wishlist' | 'qr_links';

export type ModuleUsageMetricKey =
    | 'posts'
    | 'comments'
    | 'reactions'
    | 'commentsPerPost'
    | 'reactionsPerPost'
    | 'eventsWithComments'
    | 'eventsWithReactions'
    | 'media'
    | 'photoShare'
    | 'videoShare'
    | 'qrUploadShare'
    | 'stories'
    | 'responses'
    | 'suggestions'
    | 'votes'
    | 'sessions'
    | 'wishes'
    | 'qrJoins'
    | 'qrUploads';

/** PER_EVENT and PER_POST carry `average` and `median`; SHARE carries `share` (0–1). */
export type ModuleUsageMetricKind = 'PER_EVENT' | 'PER_POST' | 'SHARE';

export interface ModuleUsageMetricDto {
    key: ModuleUsageMetricKey;
    kind: ModuleUsageMetricKind;
    average: number | null;
    median: number | null;
    share: number | null;
}

export interface ModuleUsageRowDto {
    moduleKey: ModuleUsageModuleKey;
    /** True when fewer than `minEvents` events have the module on; every number below is then null and `metrics` empty. */
    suppressed: boolean;
    eventsWithModule: number | null;
    /** Events with the module on that have at least one item (wishlist: bank details saved; qr_links: a link created). */
    eventsUsed: number | null;
    metrics: ModuleUsageMetricDto[];
}

/** GET /api/admin/metrics/module-usage?since&until&eventTypeKey&planCode — active, non-demo events created in range. */
export interface ModuleUsageResponseDto {
    minEvents: number;
    /** Null when fewer than `minEvents` events match; every row is then suppressed. */
    eventsInScope: number | null;
    modules: ModuleUsageRowDto[];
}

export interface TranslationMetricsRowDto {
    kind: 'POST' | 'COMMENT';
    /** `und` when unknown. */
    sourceLanguage: string;
    targetLanguage: string;
    taps: number;
    savedCopyTaps: number;
    newTranslations: number;
    charsSent: number;
}

/** GET /api/admin/metrics/translations?since&until — anonymous counts over UTC days, `until` exclusive. */
export interface TranslationMetricsResponseDto {
    monthCharsUsed: number;
    monthCharBudget: number;
    minEvents: number;
    /** Null when fewer than `minEvents` events used translation in the range. */
    events: number | null;
    rows: TranslationMetricsRowDto[];
}

export interface PlatformNewsletterMetricsDto {
    pending: number;
    confirmed: number;
    unsubscribed: number;
    rewardsIssued: number;
}

export interface PlatformStorageMetricsDto {
    usedBytes: number;
    pendingPurgeBytes: number;
    committedBytes: number;
    paidUsedBytes: number;
    freeUsedBytes: number;
    purchasedExtraBytes: number;
    estimatedMonthlyCostMinor: number;
    costCurrency: string;
}

export interface EventDashboardRowDto {
    eventId: string;
    planTierCode: string;
    eventType: string;
    startAt: string | null; // null on a lite event without a date
    storageQuotaBytes: number | null;
    guestQuotaMax: number | null;
}

export interface CalendarDaySummaryDto {
    date: string;
    eventCount: number;
    planMix: Record<string, number>;
    storageBytesTotal: number;
    guestCapTotal: number;
    hasUnlimitedStorageQuota: boolean;
    hasUnlimitedGuestCap: boolean;
}

export interface CalendarLoadThresholdsDto {
    lowMax: number;
    mediumMax: number;
    highMax: number;
}

export interface CalendarSummaryResponseDto {
    days: CalendarDaySummaryDto[];
    thresholds: CalendarLoadThresholdsDto;
}

// Volume only — the backend dropped the estimated cost fields (cost-tracking-fe-integration.md §4).
export interface PlanTimelineRowDto {
    planTierCode: string;
    weekStart: string;
    eventCount: number;
}

export interface ProviderActualDto {
    provider: string;
    periodStart: string;
    periodEnd: string;
    amountMinor: number | null;
    currency: string | null;
    detail: Record<string, unknown>;
    fetchedAt: string;
}

// Only reconciled providers — one that never reconciled is absent, not zero.
export interface CostSummaryResponseDto {
    providerActuals: ProviderActualDto[];
}

// GUEST: the one code a lite event (a plan without posts) gets; only the system makes it. Its scan lists guestActions.
// See guestwall-be docs/fe-guides/lite-tiers-fe-integration.md §3.
export type QrTargetType = 'EVENT_JOIN' | 'MEDIA_UPLOAD' | 'GUEST';
// What a scanner can do without an account, in display order.
export type QrGuestAction = 'UPLOAD' | 'WISH';
export type QrLinkStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED' | 'TARGET_UNAVAILABLE';

export interface QrLinkPatchDto {
    targetType?: QrTargetType;
    maxGuests?: number;
    label?: string;
    metadata?: Record<string, unknown>;
    expiresAt?: string;
}

export interface QrLinkResponseDto {
    id: string;
    eventId: string;
    token: string;
    publicUrl: string;
    targetType: QrTargetType;
    targetId: string | null;
    status: QrLinkStatus;
    maxGuests: number | null;
    label: string | null;
    labelKey: string | null;
    metadata: Record<string, unknown>;
    autoGenerated: boolean;
    expiresAt: string | null;
    revokedAt: string | null;
    createdByUserId: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface EventStreamTokenDto {
    token: string;
    expiresInMs: number;
}

export interface QrLinkStatsDto {
    qrLinkId: string;
    label: string | null;
    labelKey: string | null; // same contract as QrLinkResponseDto.labelKey
    targetType: QrTargetType;
    status: QrLinkStatus;
    joinCount: number;
    // On the event's own link (autoGenerated EVENT_JOIN) these are the event's limit and free places, null when
    // it has no limit. Otherwise null means the invitation behind the link is missing (TARGET_UNAVAILABLE).
    maxGuests: number | null;
    remainingSlots: number | null;
    lastJoinedAt: string | null;
    uploadCount: number;
}

export interface QrLinkResolutionDto {
    status: QrLinkStatus;
    targetType: QrTargetType;
    // [] unless the code is ACTIVE: GUEST lists UPLOAD and/or WISH, MEDIA_UPLOAD lists UPLOAD, EVENT_JOIN lists WISH
    // while the wishbook is in the plan.
    guestActions?: QrGuestAction[];
    eventId?: string;
    eventTitle?: string;
    eventSubtitle?: string | null;
    // Only for an active code, like the title. Missing from a backend older than these fields (KAN-304).
    uploadFrame?: UploadFrame;
    eventStartAt?: string | null;
    eventTimezone?: string | null;
    coverMediaId?: string | null;
    // Read the cover from here: the scanner isn't a member, so GET /api/medias/{id} refuses them.
    // Only for drawing it: uploaderMemberId, anonymousUploaderName, originalFilename and storageKey come back null, metadata {}.
    coverMedia?: MediaResponseDto | null;
    // The event's theme, null for the default look. Its illustration takes the cover's place, as on the feed banner.
    theme?: EventThemeDto | null;
    eventStatus?: EventStatus;
    inviteToken?: string;
    requiresAuth?: boolean;
    requiresGuestKey?: boolean;
    // On a join link: the event's upload code, while it can upload. On an upload or guest code: the join
    // link's invite token, while it works. Lets one scan offer both (KAN-208).
    uploadToken?: string;
    joinInviteToken?: string;
    // The token a wish from this scan goes through, without an account: the code's own, or the event's join
    // code's. Missing when the event takes no wishes, and from a backend older than this field.
    wishToken?: string;
    // The event's online invitation while guests can open it (KAN-239): same rule as the event's own
    // invitationSlug. Missing when there is none, and from a backend older than this field.
    invitationSlug?: string | null;
    // Whether the event has an invitation guests can open, published or not: on a join link, its signed-out
    // feed is the invitation. Missing from a backend older than this field.
    offersInvitation?: boolean;
}

// POST /api/qr/{token}/wishes: a wish left through a GUEST code, with no account. See
// guestwall-be docs/fe-guides/lite-tiers-fe-integration.md §4.
// Since KAN-219 it also takes multipart/form-data: this DTO as a `wish` JSON part plus an optional `audio` part.
export interface QrWishRequestDto {
    guestName: string;
    // Optional when the request carries a recording; the server needs one of the two (3132).
    message?: string;
    ageConfirmed: true;
    acceptedTermsVersion: string;
    acceptedGuidelinesVersion: string;
}

export interface QrWishResponseDto {
    id: string;
    createdAt: string;
}

// provider + providerEventId identify a delivery; there is no separate id.
export interface UnprocessedWebhookDto {
    provider: string;
    providerEventId: string;
    eventType: string;
    receivedAt: string;
    // False only for deliveries stored before bodies were kept — those need a human.
    replayable: boolean;
}

export type NotificationSweepResponseDto = Record<string, number>;

export interface EventPatchDto {
    title?: string;
    subtitle?: string;
    description?: string;
    visibility?: EventVisibility;
    startAt?: string;
    endAt?: string;
    timezone?: string;
    locationName?: string;
    locationAddress?: string;
    mapsUrl?: string;
    coverMediaId?: string;
    brandingSettings?: Record<string, unknown>;
    rsvpDeadline?: string;
    // NONE turns the frame off; leave it out to keep the current one.
    uploadFrame?: UploadFrame;
    // DRAFT only: switches the draft to another of its plan's durations.
    // Sending the current one back is a no-op. (keepOriginals was removed
    // 2026-09-23; sending it is a 400.)
    coverageOptionId?: string;
}

export interface EventDeletionRequestDto {
    otpCode: string;
}

// gdpr-self-service-fe-integration.md — POST /api/me/deletion-requests.
export interface AccountDeletionConfirmRequestDto {
    otpCode: string;
}

// One entry of details.events on 409 ACCOUNT_DELETE_HAS_HOSTED_EVENTS (5124).
export interface AccountDeletionBlockingEvent {
    eventId: string;
    title: string;
}

export interface CoHostInviteRequestDto {
    userId: string;
}

export interface EventHostRequestDto {
    eventId: string;
    memberId: string;
    displayOrder: number;
}

export interface EventHostResponseDto {
    id: string;
    eventId: string;
    memberId: string;
    displayOrder: number;
    createdAt: string;
}

export interface EventHostPatchDto {
    displayOrder?: number;
}

export interface EventInvitationResponseDto {
    id: string;
    eventId: string;
    inviteCode: string;
    inviteToken: string; // server generates a UUID if omitted on write — always present on read
    email: string | null;
    firstName: string | null;
    lastName: string | null;
    maxGuests: number;
    expiresAt: string | null;
    usedAt: string | null;
    createdAt: string;
    role: EventRole;
}

export interface CoHostInvitationRequestDto {
    email: string;
    firstName?: string;
    lastName?: string;
    expiresAt?: string;
}

export interface EventGiftAccountRequestDto {
    iban: string;
    accountHolder: string;
    bankName: string;
    note?: string;
}

export interface EventGiftAccountResponseDto {
    id: string;
    eventId: string;
    iban: string;
    accountHolder: string;
    bankName: string;
    note: string | null;
    updatedAt: string;
}

// A wish's recording (KAN-219). url is presigned and short-lived: refetch the list for a fresh one.
export interface WishAudioDto {
    url: string;
    durationMs: number;
}

// POST /api/events/{eventId}/wishbook. Since KAN-219 it also takes multipart/form-data: this DTO as a
// `wish` JSON part plus an optional `audio` part (the recording).
export interface WishbookEntryRequestDto {
    // Optional when the request carries a recording; the server needs one of the two (3132).
    message?: string;
    guestName?: string;
}

// PUT /api/wishbook/{entryId} — the author only, while the event is ACTIVE (KAN-217).
// A blank or missing message drops the text, so send the current text when only the recording changes.
export interface WishbookEntryEditDto {
    message?: string;
    // Drops the stored recording. Ignored when a new one is sent.
    removeAudio?: boolean;
}

export interface WishbookEntryResponseDto {
    id: string;
    eventId: string;
    authorMemberId: string | null;
    guestName: string;
    // null for a voice-only wish (KAN-219).
    message: string | null;
    // Hosts, co-hosts and the author only; null for everyone else and for a wish without one.
    audio: WishAudioDto | null;
    createdAt: string;
    canDelete: boolean;
    // Starred for the book (2026-10-06). Hosts get true/false; everyone else gets null.
    highlighted: boolean | null;
}

// Boy or Girl? quiz — module he_or_she, GENDER_REVEAL only (he-or-she-quiz-fe-integration.md).
// The API uses HE/SHE; the labels are Boy/Girl.
export type HeOrSheValue = 'HE' | 'SHE';
export type QuizAnswerType = 'HE_SHE' | 'YES_NO' | 'CHOICE' | 'DATE' | 'TIME' | 'NUMBER' | 'FILL_GAP' | 'FREE_TEXT';

export interface QuizOption {
    id: string;
    label: string;
}

export interface QuizQuestionDto {
    id: string;
    answerType: QuizAnswerType;
    prompt: string;
    // CHOICE only.
    options: QuizOption[] | null;
    sortOrder: number;
}

// GET /he-or-she; PUT /answers and PUT /settings return it too.
export interface HeOrSheViewDto {
    status: 'OPEN' | 'CLOSED';
    // When voting closes. Closed is computed on read, so refetch when it passes.
    closesAt: string | null;
    canGuess: boolean;
    myGuess: HeOrSheValue | null;
    // Null for a member who hasn't voted while OPEN; never null for hosts or once CLOSED.
    tally: { he: number; she: number } | null;
    questions: QuizQuestionDto[];
    // questionId -> canonical value.
    myAnswers: Record<string, string>;
}

// GET and PUT /api/public/feed/{token}/he-or-she: a guest's vote from an invitation's link, with no account. Only on an
// event with the module and without posts.
export interface GuestVoteViewDto {
    status: 'OPEN' | 'CLOSED';
    closesAt: string | null;
    // Null without a known X-Vote-Token.
    myGuess: HeOrSheValue | null;
    // Null until this browser has voted or voting has closed.
    tally: { he: number; she: number } | null;
}

export interface GuestVoteRequestDto {
    name: string;
    guess: HeOrSheValue;
    // The trap for bots: people never see the field.
    website: string;
}

// voteToken: only for a new vote. It lets the same browser change it.
export interface GuestVoteResultDto extends GuestVoteViewDto {
    voteToken?: string | null;
}

// PUT /answers: the caller's whole set. An extra question left out has its answer cleared.
export interface HeOrSheAnswersRequestDto {
    guess: HeOrSheValue;
    answers: { questionId: string; value: string }[];
}

// PUT /settings (host). Null clears it, so voting stays open.
export interface HeOrSheSettingsRequestDto {
    closesAt: string | null;
}

export interface QuizQuestionRequestDto {
    answerType: QuizAnswerType;
    prompt: string;
    options?: string[];
}

export interface QuizQuestionPatchDto {
    prompt?: string;
    // Send an option's id to keep it.
    options?: { id?: string; label: string }[];
    sortOrder?: number;
}

// GET /results (host): every answer by name. An empty answers[] means nobody answered it.
export interface HeOrSheResultsDto {
    main: { memberId: string; displayName: string; avatarUrl: string | null; guess: HeOrSheValue }[];
    questions: { questionId: string; answers: { memberId: string; displayName: string; avatarUrl: string | null; value: string }[] }[];
}

// Quiz & Polls — module quiz_polls, WEDDING and BAPTISM only (quiz-polls-fe-integration.md).
// Same answer types and canonical values as Boy or Girl?.
export type QuizQuestionKind = 'QUIZ' | 'POLL';

export interface QuizPollsTallyEntry {
    value: string;
    count: number;
}

export interface QuizPollsQuestion {
    id: string;
    kind: QuizQuestionKind;
    // QUIZ: CHOICE, YES_NO or HE_SHE only.
    answerType: QuizAnswerType;
    prompt: string;
    options: QuizOption[] | null;
    sortOrder: number;
    myAnswer: string | null;
    // QUIZ only: hosts always, everyone once CLOSED. CHOICE: an option id.
    correctValue: string | null;
    // Most given first, never names. POLL: hosts, members who answered it, everyone once CLOSED.
    // QUIZ: hosts and once CLOSED.
    tally: QuizPollsTallyEntry[] | null;
}

export interface QuizPollsLeaderboardEntry {
    rank: number;
    memberId: string;
    displayName: string;
    avatarUrl: string | null;
    correct: number;
}

// GET /quiz-polls; answer writes, PUT /settings and POST /close return it too.
export interface QuizPollsViewDto {
    status: 'OPEN' | 'CLOSED';
    // Closed is computed on read, so refetch when it passes.
    closesAt: string | null;
    canAnswer: boolean;
    // The two sides of a HE_SHE question; null shows the event type's default.
    heLabel: string | null;
    sheLabel: string | null;
    questions: QuizPollsQuestion[];
    // Once CLOSED, never for hosts, null with no QUIZ questions.
    myScore: { correct: number; total: number } | null;
    // Hosts always, everyone once CLOSED, null with no QUIZ questions.
    leaderboard: QuizPollsLeaderboardEntry[] | null;
}

// PUT /settings (host): a replace. Allowed while CLOSED, so a future time or null reopens.
export interface QuizPollsSettingsRequestDto {
    closesAt: string | null;
    heLabel: string | null;
    sheLabel: string | null;
}

// POST /questions (host). correctValue: QUIZ only, required; CHOICE names the option by its label.
export interface QuizPollsQuestionRequestDto {
    kind: QuizQuestionKind;
    answerType: QuizAnswerType;
    prompt: string;
    options?: string[];
    correctValue?: string;
}

// PATCH /questions/{id} (host). Kind and type never change.
export interface QuizPollsQuestionPatchDto {
    prompt?: string;
    options?: { id?: string; label: string }[];
    sortOrder?: number;
    correctValue?: string;
}

// GET /results (host): every answer by name.
export interface QuizPollsResultsDto {
    questions: HeOrSheResultsDto['questions'];
}

// GET|POST /api/events/{eventId}/wishbook/book (wishbook-book-fe-integration.md).
// downloadUrl only when READY; it's presigned and expires, so fetch GET again right before downloading.
export type WishbookBookStatus = 'QUEUED' | 'RUNNING' | 'READY' | 'FAILED';

export interface WishbookBookDto {
    status: WishbookBookStatus;
    requestedAt: string;
    finishedAt: string | null;
    // pageCount, entryCount, byteSize and downloadUrl are non-null only when READY; a rebuild hides the old figures.
    pageCount: number | null;
    entryCount: number | null;
    byteSize: number | null;
    // Non-null only when FAILED. An open set: never branch on a closed union. Everything means "try again"
    // (RENDERER_* | STORAGE_FAILED | DB_UNAVAILABLE | PROCESSING_STALLED | BUILD_ERROR | RENDERER_NOT_CONFIGURED |
    // MODULE_UNAVAILABLE | EVENT_SUSPENDED): show one generic line, never one per code.
    // The one exception is CONTENT_CHANGED: a wish (or its author's account, or the event cover) was removed since
    // the book was made, so the old book is gone. It gets its own message, "A wish was removed since the book was
    // made - create it again", with the same build button. Never retried automatically.
    failureCode: string | null;
    downloadUrl: string | null;
}

// GET|PUT /api/events/{eventId}/wishbook/book-texts. null = the default (shown as placeholder).
// PUT is a replace, not a patch: send all four.
export interface WishbookBookTextsRequestDto {
    subtitle: string | null;
    dedication: string | null;
    closingTitle: string | null;
    closingBody: string | null;
}

export interface WishbookBookTextsDto extends WishbookBookTextsRequestDto {
    defaults: { subtitle: string; dedication: string; closingTitle: string; closingBody: string };
}

export const WISHBOOK_BOOK_TEXT_LIMITS = { subtitle: 80, dedication: 400, closingTitle: 80, closingBody: 300 } as const;
// dedication and closingBody keep line breaks (BE caps them at 6 lines, blank separator lines included); the others are single-line.
export const WISHBOOK_BOOK_TEXT_MAX_LINES = 6;

// GET /api/event-invitations/{inviteToken}/preview — public, unauthenticated.
// Powers the per-event invite onboarding page; expired/alreadyUsed are not
// errors, they're states to render. alreadyUsed means the link has no guest
// places left (a shared join link stays false until it is full), and doesn't
// imply the current visitor is one of those who used it.
export interface EventInvitationPreviewDto {
    inviteToken: string;
    eventId: string;
    eventTitle: string;
    eventSubtitle: string | null;
    eventDescription: string | null;
    // When the event runs, with its UTC offset. Show the times in eventTimezone (e.g. "Europe/Athens").
    eventStartAt: string;
    eventEndAt: string | null;
    eventTimezone: string;
    // The venue name only.
    eventLocationName: string | null;
    coverMediaId: string | null;
    // Read the cover from here: the visitor isn't a member, so GET /api/medias/{id} refuses them.
    // Only for drawing it: uploaderMemberId, anonymousUploaderName, originalFilename and storageKey come back null, metadata {}.
    coverMedia: MediaResponseDto | null;
    // The event's theme, null for the default look. Its illustration takes the cover's place, as on the feed banner.
    theme: EventThemeDto | null;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    expired: boolean;
    alreadyUsed: boolean;
    // Why alreadyUsed is true: this is the event's own link and the event is full. False on every other
    // invitation, and missing from a backend older than this field (2026-12-29).
    eventFull?: boolean;
    // Added 2026-09-27: null on a normal event. While claimed is false the
    // honorees may not know yet, so guest-facing copy must not spoil it.
    gift: GiftFramingDto | null;
    // A vendor link's type ("You're invited as the photographer."); null on every other link. On a vendor
    // link alreadyUsed means the event holds as many vendors as its plan allows.
    vendorType?: PartnerRole | null;
}

export interface EventMemberRequestDto {
    eventId: string;
    userId?: string;
    invitationId?: string;
    role: EventRole;
    displayName: string;
    nickname?: string;
    isFeatured?: boolean; // optional on the wire — defaults to false server-side
    joinedAt: string;
}

export interface EventMemberResponseDto {
    id: string;
    eventId: string;
    userId: string | null;
    invitationId: string | null;
    role: EventRole;
    displayName: string;
    nickname: string | null;
    // A catalog roleKey (resolve with lib/memberRoles.ts) and free text. Both
    // null when the member_roles module is off. Set only with PUT …/role.
    relationshipRole: string | null;
    customRelationshipRole: string | null;
    isFeatured: boolean;
    avatarUrl: string | null;
    joinedAt: string;
    rsvpId: string | null;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export interface EventMemberPatchDto {
    displayName?: string;
    nickname?: string;
    isFeatured?: boolean;
}

// isEnabled and configuration follow the event's plan and MODULE_UNLOCKs;
// hosts can't change them. See plan-owned-modules-fe-integration.md.
export interface EventModuleResponseDto {
    id: string;
    eventId: string;
    moduleKey: ModuleKey;
    isEnabled: boolean;
    configuration: Record<string, unknown> | null;
    createdAt: string;
    isAvailable: boolean;
    // Whether the event's plan, an add-on or a grant covers the module, whatever the event's state. isEnabled can be on
    // without it. Missing from an older backend and the demo.
    isIncluded?: boolean;
    // Whether the host can set the module up now: true before the event is paid too, while isAvailable is still false.
    // Null outside the event's own module lists, missing from an older backend: read it with canSetUpModule.
    isAvailableForSetup?: boolean | null;
}

// `EventModuleResponseDto.configuration` is untyped on the wire (it's a free-form
// JSON blob per module). Known per-moduleKey shapes go here so callers can cast
// to something typed instead of reaching into `Record<string, unknown>` by hand.
// See event-type-feature-toggles-quotas-fe-integration.md §2.
export interface GalleryModuleConfiguration {
    qrUploadEnabled: boolean;
    // Every member can download the prebuilt archive after the event (REUNION). Absent means off.
    memberArchiveAfterEnd?: boolean;
}

export interface RsvpModuleConfiguration {
    // The event was live before its invitation brought RSVP: the block starts hidden until the host's first save.
    startsHidden?: boolean;
}

// GET /api/events/{eventId}/media/member-archive. availableFrom is null unless NOT_YET; parts is
// empty unless READY. Part urls are presigned and expire: fetch again for each download.
export type MemberArchiveAvailability = 'NOT_YET' | 'PREPARING' | 'READY' | 'UNAVAILABLE';

export interface MemberArchivePartDto {
    part: number;
    totalParts: number;
    bytes: number;
    url: string;
}

export interface MemberArchiveResponseDto {
    status: MemberArchiveAvailability;
    availableFrom: string | null;
    parts: MemberArchivePartDto[];
}

// GET /api/event-types/{eventTypeKey}/modules — the event type's own module
// defaults, fetched live (not copied onto the event, not cached across it).
// See event-type-feature-toggles-quotas-fe-integration.md §3: `defaultConfig`
// is where a module's quota/cap for that event type lives (e.g. `maxSections`
// for `schedule`) when the cap isn't a per-event `EventModule.configuration`
// value. `applicability` mirrors the admin event-type/module registry
// (event-lifecycle-locks-and-event-types-fe-integration.md).
// DEFAULT_ON only means "this event type supports the module"; whether it is
// on for an event is the plan's call.
export type EventTypeModuleApplicability = 'UNSUPPORTED' | 'DEFAULT_ON';

export interface EventTypeModuleResponseDto {
    eventTypeKey: EventTypeConvention;
    moduleKey: ModuleKey;
    applicability: EventTypeModuleApplicability;
    defaultConfig: Record<string, unknown>;
    sortOrder: number;
    // Only non-null when the call passed `planTierCode`: true if that plan
    // covers the module, false if it would need a MODULE_UNLOCK/upgrade, null
    // ("unknown yet") when no planTierCode was given. See
    // event-lifecycle-locks-and-event-types-fe-integration.md §3.
    includedInPlan: boolean | null;
    // Admin endpoints only: per-event-type wording overrides, null = default.
    name?: LocalizedText | null;
    description?: LocalizedText | null;
    cardLabel?: LocalizedText | null;
}

// PATCH /api/admin/event-types/{eventTypeKey}/modules/{moduleKey} — every field
// optional. `defaultConfig` here is only the seed template for new per-plan
// rows; a plan's live value is PlanTierModuleConfigDto below. See
// event-lifecycle-locks-and-event-types-fe-integration.md "Admin: editing the matrix".
export interface EventTypeModulePatchDto {
    defaultConfig?: Record<string, unknown>;
    sortOrder?: number;
    // Omit = unchanged, null = back to the default. Both en and el required when set.
    name?: LocalizedText | null;
    description?: LocalizedText | null;
    cardLabel?: LocalizedText | null;
}

// What an event type has in one of its lists, by key, each in the order the server knows them.
export interface EventTypeModuleChoicesPartDto {
    // There with no switch.
    always: string[];
    on: string[];
    off: string[];
}

// GET/PUT /api/admin/event-types/{eventTypeKey}/modules/choices: which modules the invitation and Social Feed have on an
// event of this type, and which sections its invitation can have.
export interface EventTypeModuleChoicesDto {
    invitation: EventTypeModuleChoicesPartDto;
    socialFeed: EventTypeModuleChoicesPartDto;
    sections: EventTypeModuleChoicesPartDto;
}

// What is switched on. The rest goes off.
export type EventTypeModuleChoicesRequestDto = Record<keyof EventTypeModuleChoicesDto, string[]>;

// GET /api/admin/plan-tiers/{planTierId}/modules — one row per module the
// plan's event type supports. Runtime source of truth for per-plan module
// config (plan-tiers-by-event-type-fe-integration.md §6).
export interface PlanTierModuleConfigDto {
    moduleKey: ModuleKey;
    defaultConfig: Record<string, unknown>;
}

// PATCH /api/admin/plan-tiers/{planTierId}/modules/{moduleKey}
export interface PlanTierModuleConfigPatchDto {
    defaultConfig: Record<string, unknown>;
}

export interface EventSessionRequestDto {
    eventId: string;
    title: string;
    description?: string;
    startAt?: string;
    endAt?: string;
    locationName?: string;
    mapsUrl?: string;
    locationAddress?: string;
    displayOrder: number;
    isSecondary?: boolean; // defaults to false; at most one non-deleted session per event
    rsvpEnabled?: boolean; // defaults to false; guests may answer for this session only when true
    isMain?: boolean; // restores a missing main session; its dates and location come from the event (5123 if one exists)
}

export interface EventSessionResponseDto {
    id: string;
    eventId: string;
    title: string;
    description: string | null;
    startAt: string | null;
    endAt: string | null;
    locationName: string | null;
    mapsUrl: string | null;
    // The main session's mirrors the event's own address.
    locationAddress: string | null;
    displayOrder: number;
    isMain: boolean; // system-managed, read-only — set only via initialSessionTitle at event creation
    isSecondary: boolean;
    rsvpEnabled: boolean;
    createdAt: string;
    deletedAt: string | null;
}

export interface EventSessionPatchDto {
    title?: string;
    description?: string | null;
    startAt?: string | null;
    // null/omitted = unchanged; clearEndAt: true removes the end time (wins over endAt).
    endAt?: string | null;
    clearEndAt?: boolean;
    locationName?: string;
    mapsUrl?: string | null;
    locationAddress?: string;
    displayOrder?: number;
    isSecondary?: boolean;
    rsvpEnabled?: boolean;
}

export interface RsvpRequestDto {
    eventMemberId: string;
    attendanceStatus: AttendanceStatus;
    phone?: string;
    adultCount: number;
    childCount: number;
    notes?: string;
    submittedAt: string;
}

export interface RsvpPlusOnes {
    adultCount: number;
    childCount: number;
}

export interface RsvpResponseDto {
    id: string;
    eventMemberId: string;
    attendanceStatus: AttendanceStatus;
    phone: string | null;
    adultCount: number;
    childCount: number;
    notes: string | null;
    submittedAt: string;
    updatedAt: string;
    // KAN-50 (guestwall-be): optional until that backend release is on every environment.
    // The member's name, for every RSVP: the only place a reply-only guest's name appears.
    guestName?: string | null;
    // A reply from a published invitation, by a guest with no account and no place in the member list.
    replyOnly?: boolean;
    // Typed on the invitation's form; null for replies made in the app.
    email?: string | null;
    // The reply's phone matched another RSVP on the event (last ten digits). The host keeps or removes it.
    possibleDuplicate?: boolean;
}

export interface RsvpPatchDto {
    attendanceStatus?: AttendanceStatus;
    phone?: string;
    adultCount?: number;
    childCount?: number;
    notes?: string;
}

export interface RsvpSessionResponsRequestDto {
    rsvpId: string;
    eventSessionId: string;
    isAttending: boolean;
}

export interface RsvpSessionResponsResponseDto extends RsvpSessionResponsRequestDto {
    id: string;
    createdAt: string;
}

// PATCH /api/rsvp-session-responses/{id} — same checks as create.
export interface RsvpSessionResponsPatchDto {
    isAttending: boolean;
}

// GET /api/events/{eventId}/rsvps/report?reportType=… — host-only. Labels arrive in the request
// language. Sections that don't apply to reportType are null; [] means "applies, nothing to show".
export interface RsvpReportDto {
    reportType: RsvpReportType;
    header: RsvpReportHeaderDto;
    totals: RsvpReportTotalsDto;
    categories: RsvpReportCategoryDto[] | null;
    sessions: RsvpReportSessionDto[] | null;
    groups: RsvpReportGroupDto[] | null;
}

export interface RsvpReportHeaderDto {
    eventTitle: string;
    eventTypeName: string | null;
    eventDate: string | null; // yyyy-MM-dd, already in the event's timezone; null while the event has no date
    generatedAt: string;
}

export interface RsvpReportTotalsDto {
    responses: number;
    people: number;
    adults: number;
    children: number;
}

export interface RsvpReportCategoryDto {
    label: string;
    attending: boolean;
    comingSessionIds: string[];
    noAnswerSessionIds: string[];
    responses: number;
    people: number;
    percentOfPeople: number | null;
}

export interface RsvpReportSessionDto {
    sessionId: string;
    title: string;
    people: number;
    noAnswerPeople: number;
}

export interface RsvpReportGroupDto {
    label: string;
    attending: boolean;
    comingSessionIds: string[];
    noAnswerSessionIds: string[];
    responses: number;
    people: number;
    rows: RsvpReportRowDto[];
}

export interface RsvpReportRowDto {
    rsvpId: string;
    name: string;
    phone: string | null;
    adults: number;
    children: number;
    notes: string | null;
}

// --- §6 Media domain ---

export interface MediaResponseDto {
    id: string;
    eventId: string;
    uploaderMemberId: string | null;
    anonymousUploaderName: string | null;
    storageKey: string;
    // null while a video is PROCESSING or FAILED: there is no playable file yet.
    mediaUrl: string | null;
    status: MediaStatus;
    thumbnailUrl: string | null;
    originalFilename: string;
    mimeType: string;
    mediaType: MediaTypeConvention;
    fileSize: number;
    width: number | null;
    height: number | null;
    durationSeconds: number | null;
    metadata: MediaMetadata;
    createdAt: string;
    deletedAt: string | null;
    // GUEST unless a vendor uploaded it to the Pro album.
    collection?: MediaCollection;
    // The vendor credit on a Pro item; null on guest items.
    proCredit?: ProCreditDto | null;
}

// Rows uploaded before 2026-09-24 may lack uploadContext; the backend treats
// those as GALLERY.
export interface MediaMetadata {
    uploadContext?: MediaUploadContext;
    // On a FAILED video: why. See lib/videoFailure.ts for the reasons with their own copy.
    processingError?: string;
    [key: string]: unknown;
}

export interface MediaBatchFailedItemDto {
    filename: string;
    errorCode: string;
    message: string;
}

export interface MediaBatchUploadResponseDto {
    created: MediaResponseDto[];
    failed: MediaBatchFailedItemDto[];
}

export interface MediaArchivePartDto {
    part: number;
    itemCount: number;
    sizeBytes: number;
}

// GET /api/events/{eventId}/media/summary — hosts only. The manifest's two counts, without
// planning an archive.
export interface MediaSummaryDto {
    photoCount: number;
    videoCount: number;
}

export interface MediaArchiveManifestDto {
    variant: MediaArchiveVariant;
    originalsAvailable: boolean;
    photoCount: number;
    videoCount: number;
    displayTotalBytes: number;
    originalTotalBytes: number;
    itemsWithoutOriginal: number;
    parts: MediaArchivePartDto[];
}

export interface QuotaExceededDetails {
    planCode: PlanTierCode;
    used: number;
    limit: number;
    incomingBytes?: number;
}

export interface EventUsageResponseDto {
    eventId: string;
    planTier: PlanTierCode;
    // The plan's name, on sale or not. Missing from an older backend.
    planTierName?: string;
    storageBytes: number;
    planStorageBytes: number | null;
    extraStorageBytes: number;
    storageLimitBytes: number | null;
    storagePercent: number;
    memberCount: number;
    memberLimit: number | null;
    memberPercent: number;
    // The Pro album allowance from the vendors module, and the bytes Pro items use. 0 without the module.
    proStorageBytes?: number;
    proUsedBytes?: number;
}

// POST /api/events/{eventId}/storage-checkout — host, ACTIVE only (billing-fe-guide §7b).
// Consent required since 2026-09-23, when storage packs became withdrawable.
export interface StorageCheckoutRequestDto extends WithdrawalConsentDto {
    paidServiceCode: string;
    adTracking?: AdTrackingDto;
}

// POST /api/events/{eventId}/addon-checkout — a live event buys feature add-ons (MODULE_UNLOCK) in one payment (KAN-82).
export interface AddonCheckoutRequestDto extends WithdrawalConsentDto {
    paidServiceCodes: string[];
    adTracking?: AdTrackingDto;
}

export interface OriginalMediaUrlDto {
    url: string;
}

export interface PostRequestDto {
    eventId: string;
    authorMemberId?: string;
    type: PostType;
    content?: string;
    isPinned: boolean; // required — no server-side default
    mediaIds?: string[];
}

// PATCH /api/posts/{id} — only content and isPinned are editable post-creation.
// PATCH semantics: an omitted (or null) field is left unchanged, not cleared.
export interface PostPatchRequestDto {
    content?: string | null;
    isPinned?: boolean | null;
}

// Embedded on PostResponseDto — null when the post has no author (rare,
// media-only import) or the authoring member has since left the event
// (Post.authorMember uses ON DELETE SET NULL, so the post survives but
// authorship is dropped).
export interface AuthorDto {
    memberId: string;
    displayName: string;
    nickname: string | null;
    role: EventRole;
    avatarUrl: string | null;
    // member-roles-fe-integration.md §3.1. At most one is set; both null when
    // the member_roles module is off for the event.
    roleKey: string | null;
    customRole: string | null;
    // Set while the author is a vendor of this event; null for everyone else. On posts and comments only, never on stories.
    vendorType?: PartnerRole | null;
}

export interface PostResponseDto {
    id: string;
    eventId: string;
    authorMemberId: string | null;
    author: AuthorDto | null;
    type: PostType;
    content: string | null;
    isPinned: boolean;
    // Already ordered by displayOrder and URL-resolved — render as-is.
    media: MediaResponseDto[];
    commentCount: number;
    // The post's 2 most recent comments (across the whole thread, not just
    // top-level), oldest-first, for a lightweight feed-row preview — see
    // docs/integration guides/post-recent-comments-preview-fe-integration.md.
    // Never null; stale until the feed page is refetched; not meant for
    // thread reconstruction (use GET /api/posts/{postId}/comments for that).
    recentComments: CommentResponseDto[];
    reactionCount: number;
    reactionCounts: Record<string, number>;
    myReactionType: string | null;
    // Optional compatibility field for backends that include the lookup key
    // directly on single-post responses. Event-scoped screens can derive it
    // from the active event instead.
    eventType?: EventTypeConvention;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export interface CommentRequestDto {
    postId: string;
    authorMemberId?: string;
    parentCommentId?: string;
    content: string;
}

export interface CommentResponseDto {
    id: string;
    postId: string;
    authorMemberId: string | null;
    author: AuthorDto | null;
    parentCommentId: string | null;
    content: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
}

export interface ReactionRequestDto {
    postId: string;
    memberId: string;
    reactionType: string;
}

export interface ReactionResponseDto extends ReactionRequestDto {
    id: string;
    createdAt: string;
}

// GET /api/posts/{postId}/reactions. Counts only: who reacted is never sent, except the
// caller's own reaction (or the demo guest's, when acting as one), which the unreact needs.
export interface PostReactionsResponseDto {
    reactionCount: number;
    reactionCounts: Record<string, number>;
    myReaction: ReactionResponseDto | null;
}

export interface StoryRequestDto {
    eventId: string;
    authorMemberId?: string;
    mediaId: string;
    caption?: string;
    songUrl?: string;
    // Optional — omit to let the server default to createdAt + 24h.
    expiresAt?: string;
}

export interface StoryResponseDto {
    id: string;
    eventId: string;
    authorMemberId: string | null;
    author: AuthorDto | null;
    mediaId: string;
    // As GET /api/medias/{mediaId} returns it; null where that endpoint would refuse it.
    media: MediaResponseDto | null;
    caption: string | null;
    songUrl: string | null;
    expiresAt: string;
    createdAt: string;
    deletedAt: string | null;
    // Whether the requesting member has already POSTed a view for this story.
    viewedByCurrentUser: boolean;
}

export interface StoryBatchFailureDto {
    mediaId: string;
    errorCode: string;
    message: string;
}

export interface StoryBatchCreateResponseDto {
    created: StoryResponseDto[];
    failed: StoryBatchFailureDto[];
}

export interface StoryViewResponseDto {
    id: string;
    storyId: string;
    memberId: string;
    createdAt: string;
}

export interface PlaylistSuggestionRequestDto {
    eventId: string;
    title: string;
    artist?: string;
    youtubeUrl?: string;
    spotifyUrl?: string;
    comment?: string;
}

export type PlaylistVoteType = 'UPVOTE' | 'DOWNVOTE';

export interface PlaylistSuggestionResponseDto {
    id: string;
    eventId: string;
    authorMemberId: string | null;
    title: string;
    artist: string | null;
    youtubeUrl: string | null;
    spotifyUrl: string | null;
    comment: string | null;
    upvoteCount: number;
    downvoteCount: number;
    myVote: PlaylistVoteType | null;
    createdAt: string;
    deletedAt: string | null;
}

export interface PlaylistVoteRequestDto {
    playlistSuggestionId: string;
    voteType: PlaylistVoteType;
}

export interface PlaylistVoteResponseDto extends PlaylistVoteRequestDto {
    id: string;
    memberId: string;
    createdAt: string;
}

export interface PlaylistSuggestionLeaderboardDto extends Omit<PlaylistSuggestionResponseDto, 'myVote'> {
    rank: number;
    // When the host or DJ marked it played; null while unplayed. Ranking ignores it.
    playedAt?: string | null;
}

export interface PostMediaRequestDto {
    postId: string;
    mediaId: string;
    displayOrder: number;
}

export interface PostMediaResponseDto extends PostMediaRequestDto {
    id: string;
    createdAt: string;
}

// --- §7 Admin / moderation ---

export interface AuditLogRequestDto {
    eventId?: string;
    actorMemberId?: string;
    action: string;
    entityType: string;
    entityId?: string;
    changes: Record<string, unknown>;
    ipAddress?: string;
}

export interface AuditLogResponseDto {
    id: string;
    eventId: string | null;
    actorMemberId: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    changes: Record<string, unknown>;
    ipAddress: string | null;
    createdAt: string;
}

export interface ReportRequestDto {
    reporterMemberId?: string;
    eventId: string;
    targetType: ReportTargetType;
    targetId: string;
    reason: ReportReason;
    description?: string;
    status?: string;
    reviewedByMemberId?: string;
    reviewedAt?: string;
    resolutionNotes?: string;
}

export interface ReportResponseDto {
    id: string;
    reporterMemberId: string | null;
    eventId: string;
    targetType: string;
    targetId: string;
    reason: string;
    description: string | null;
    status: string | null; // set by moderators only, defaults to "OPEN" server-side
    reviewedByMemberId: string | null;
    reviewedAt: string | null;
    resolutionNotes: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface TelemetryEventRequestDto {
    eventName: string;
    userId?: string;
    eventId?: string;
    memberId?: string;
    sessionId?: string;
    platform?: string;
    ipAddress?: string;
    userAgent?: string;
    payload: Record<string, unknown>;
}

export interface TelemetryEventResponseDto {
    id: string;
    eventName: string;
    userId: string | null;
    eventId: string | null;
    memberId: string | null;
    sessionId: string | null;
    platform: string | null;
    ipAddress: string | null;
    userAgent: string | null;
    payload: Record<string, unknown>;
    createdAt: string;
}

export interface PlatformFeatureFlagRequestDto {
    featureKey: string;
    description?: string;
    isEnabled: boolean;
    configuration: Record<string, unknown>;
}

export interface PlatformFeatureFlagResponseDto {
    id: string;
    featureKey: string;
    description: string | null;
    isEnabled: boolean;
    configuration: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}

export interface PlanTierRequestDto {
    code: PlanTierCode;
    scope: PlanScope;
    name: string;
    description?: string | null;
    sortOrder: number;
    isDefault: boolean;
    isAssignable: boolean;
    isPublic: boolean;
    // Omit for true (added 2026-09-27).
    isGiftable?: boolean;
    storageBytes?: number | null;
    maxMembers?: number | null;
    // ACCOUNT scope only: an EVENT plan is priced by its coverage options, and
    // sending a price for one is a 400 INVALID_PLAN_TIER_SCOPE.
    priceAmountMinor?: number | null;
    priceCurrency?: string | null;
    billingPeriod?: BillingPeriod | null;
    discountPercent?: number | null;
    discountLabel?: string | null;
    discountStartsAt?: string | null;
    discountEndsAt?: string | null;
    // Required (must match a registered, enabled event type) when scope is
    // EVENT; must be omitted entirely when scope is ACCOUNT. Confirmed against
    // PlanTierService#requireEventTypeCoherentWithScope.
    eventTypeKey?: EventTypeConvention;
}

// A null field means "leave it". The clear flags are the only way to empty these fields, and a flag
// sent with a value for the same field is 400.
export type PlanTierPatchDto = Partial<Omit<PlanTierRequestDto, 'code' | 'scope' | 'eventTypeKey'>> & {
    clearStorageBytes?: boolean;
    clearMaxMembers?: boolean;
    clearDiscountPercent?: boolean;
    clearDiscountStartsAt?: boolean;
    clearDiscountEndsAt?: boolean;
};

// POST /api/admin/plan-tiers/{id}/duplicate — clones storage/quotas/moduleKeys
// and every coverage option (retired ones included) from the source plan into
// one or more new plans for other event types in a single call. See
// plan-tiers-by-event-type-fe-integration.md §5.
export interface PlanTierDuplicateRequestDto {
    clones: Array<{
        eventTypeKey: EventTypeConvention;
        code: PlanTierCode;
        name?: string;
        description?: string | null;
    }>;
}

export interface PlanModulesRequestDto {
    moduleKeys: ModuleKey[];
}

export interface PlanAssignmentRequestDto {
    planTierCode: PlanTierCode;
    // Events only: one of the new plan's initialOptions. Omit to keep the
    // event's term (the option of the same length, else the plan's shortest).
    // Either way the event's coverageEndsAt does not move.
    coverageOptionId?: string;
}

// POST /api/admin/plan-tiers/{id}/coverage-options — kind and months are fixed
// once created: to sell a different length, add one and retire the old one.
export interface CoverageOptionRequestDto {
    kind: CoverageOptionKind;
    months: number; // 1–120
    priceAmountMinor: number; // >= 0, in the plan's priceCurrency
    promoPriceAmountMinor?: number | null; // INITIAL only, 0 < promo < price (else 400 5151)
    sortOrder?: number;
}

// PATCH /api/admin/plan-tiers/{id}/coverage-options/{optionId} — omitted
// fields are left unchanged. Nothing is ever deleted: retire with active: false.
export interface CoverageOptionPatchDto {
    priceAmountMinor?: number;
    promoPriceAmountMinor?: number; // sets it; clearPromoPrice removes it. Both together are 400 5151.
    clearPromoPrice?: boolean;
    sortOrder?: number;
    active?: boolean;
}

export interface PlatformModulePatchDto {
    name?: string;
    description?: string | null;
    isEnabled?: boolean;
    sortOrder?: number;
}

// The EventTypeKey set itself is fixed in code, and as of the voice-pack
// change, display copy (name/tagline/voice) is deploy-managed, not
// admin-editable — only isEnabled + sortOrder remain writable here. Sending
// name/description now 400s server-side (event-type-voice-pack-fe-integration.md).
export interface PlatformEventTypePatchDto {
    isEnabled?: boolean;
    sortOrder?: number;
}

// --- Newsletter (newsletter-fe-integration.md) ---

// POST /api/newsletter/subscribe — always 202 with no body.
export interface NewsletterSubscribeRequestDto {
    email: string;
    locale?: string;
}

// POST /api/newsletter/confirm and /unsubscribe — always 204.
export interface NewsletterTokenRequestDto {
    token: string;
}

// GET /api/me/newsletter. rewardCode is non-null only while checkout would accept it.
export interface NewsletterStatusResponseDto {
    subscribed: boolean;
    confirmedAt: string | null;
    rewardCode: string | null;
    rewardExpiresAt: string | null;
}

// PUT /api/me/newsletter — `subscribed` is required.
export interface NewsletterUpdateRequestDto {
    subscribed: boolean;
}

// --- Beta feedback (beta-feedback-fe-integration.md) ---

export type BugReportDisplayMode = 'browser' | 'standalone' | 'minimal-ui' | 'fullscreen' | 'window-controls-overlay';

// POST /api/bug-reports, sent as the multipart `report` part (a Blob, never a
// string field). Unknown fields are a 400 / 3002.
export interface BugReportRequestDto {
    description: string;
    pageUrl?: string | null;
    eventId?: string | null;
    appVersion?: string | null;
    locale?: string | null;
    // An IANA id, or omitted. "" is rejected.
    timeZone?: string | null;
    viewportWidth?: number | null;
    viewportHeight?: number | null;
    displayMode?: BugReportDisplayMode | null;
    recentErrors?: RecentErrorDto[] | null;
}

// One failed API call. `path` is a route template for token routes.
export interface RecentErrorDto {
    method?: string | null;
    path?: string | null;
    status?: number | null;
    errorCode?: number | null;
    errorRef?: string | null;
    at?: string | null;
}

export interface BugReportCreatedDto {
    id: string;
    createdAt: string;
}

// POST /api/error-events/client — 204, fire and forget.
export interface ClientErrorRequestDto {
    name: string;
    message?: string | null;
    stack?: string | null;
    pageUrl?: string | null;
    appVersion?: string | null;
}

// GET /api/bug-reports(/{id}) — admin only, newest first. `recentErrors`
// holds the stored RecentErrorDto entries with every key present.
export interface BugReportResponseDto {
    id: string;
    description: string;
    pageUrl: string | null;
    eventId: string | null;
    appVersion: string | null;
    locale: string | null;
    timeZone: string | null;
    viewportWidth: number | null;
    viewportHeight: number | null;
    displayMode: string | null;
    recentErrors: Record<string, unknown>[] | null;
    // null once the reporter's account is deleted.
    reporterUserId: string | null;
    reporterRole: PlatformRole;
    userAgent: string | null;
    // Presigned GET URL; null when the report has no screenshot.
    screenshotUrl: string | null;
    createdAt: string;
}

export type ErrorEventSource = 'BACKEND' | 'BACKGROUND' | 'CLIENT';

// ?statusClass= on GET /api/error-events: 4xx or 5xx rows.
export type ErrorEventStatusClass = 'CLIENT_ERROR' | 'SERVER_ERROR';

// GET /api/error-events(/{id}) — admin only, newest lastSeenAt first. One row
// groups every occurrence of the same error; `ref` is what a 500's errorRef holds.
export interface ErrorEventResponseDto {
    id: string;
    ref: string;
    source: ErrorEventSource;
    // The response status of a BACKEND row (4xx or 5xx); null for BACKGROUND and CLIENT.
    httpStatus: number | null;
    errorType: string;
    message: string | null;
    stackTrace: string | null;
    occurrenceCount: number;
    firstSeenAt: string;
    lastSeenAt: string;
    lastRequestMethod: string | null;
    lastRequestPath: string | null;
    lastUserId: string | null;
    lastAppVersion: string | null;
    lastPageUrl: string | null;
}

// Demo events — see docs/integration guides/demo-event-fe-integration.md.
// GET /api/demo/{eventTypeKey} — public; 404 when the type has no demo; 429 past 30/min per IP.
export interface DemoSnapshotDto {
    snapshotAt: string;
    // Re-fetch before this to refresh media URLs.
    presignedUrlsValidUntil: string | null;
    viewerUserId: string;
    viewerMemberId: string;
    event: EventDetailResponseDto;
    members: EventMemberResponseDto[];
    posts: PostResponseDto[];
    comments: CommentResponseDto[];
    reactions: ReactionResponseDto[];
    // Includes expired stories.
    stories: StoryResponseDto[];
    // phone is always null.
    rsvps: RsvpResponseDto[];
    media: MediaResponseDto[];
    playlistSuggestions: PlaylistSuggestionResponseDto[];
    wishbookEntries: WishbookEntryResponseDto[];
    // A fixed fake; null when the wishlist module is off.
    giftAccount: EventGiftAccountResponseDto | null;
    // token is a "demo-qr-…" placeholder.
    qrLinks: QrLinkResponseDto[];
    // The event's QR card designs, as /api/events/{id}/qr-card-templates returns them; empty when
    // the event has none. Absent from a snapshot served by a backend that predates the field.
    qrCardTemplates?: QrCardTemplateDto[];
    // The event's own keepsake book, carried only while it is READY; its downloadUrl expires with
    // the media URLs. Null when it has none, absent from a snapshot that predates the field.
    wishbookBook?: WishbookBookDto | null;
    // The designed invitation, as /api/events/{id}/feed-layout returns it, without personal details; null when the
    // event has none. Its fonts and font pairings are empty then. All three are absent from an older backend.
    feedLayout?: FeedLayoutDto | null;
    invitationFonts?: InvitationFontDto[];
    typographyPresets?: TypographyPresetOption[];
    usage: EventUsageResponseDto;
}

// GET/PUT /api/admin/demo-events — admin only.
export interface DemoEventResponseDto {
    eventTypeKey: string;
    eventId: string;
    eventTitle: string;
    designatedByUserId: string | null;
    designatedAt: string;
}

export interface DemoEventDesignationRequestDto {
    eventId: string;
}

// Gift mode (2026-09-27): gift-mode-fe-integration.md.
export type GiftHandoverStatus = 'NOT_ISSUED' | 'ISSUED' | 'LOCKED' | 'CLAIMED' | 'COMPLETED' | 'VOID';

// CLAIMABLE doesn't check the event: the claim can still answer 5092. Treat an
// unknown state as not claimable.
export type GiftClaimState = 'CLAIMABLE' | 'LOCKED' | 'ALREADY_CLAIMED' | 'VOID';

// PUT /api/events/{eventId}/gift — primary host only (4011). A full replace:
// omitting recipientEmail clears it.
export interface GiftHandoverRequestDto {
    recipientLabel: string; // required, max 120
    giverDisplayName: string; // required, max 80
    recipientEmail?: string; // max 255; this verified address claims without the PIN
}

// PUT and GET /api/events/{eventId}/gift. Never carries the PIN.
export interface GiftHandoverResponseDto {
    status: GiftHandoverStatus;
    recipientLabel: string;
    giverDisplayName: string;
    recipientEmail: string | null;
    // The live card's claim token; null until a card is issued.
    token: string | null;
    cardIssuedAt: string | null;
    claimedByDisplayName: string | null;
    claimedAt: string | null;
    // Only while CLAIMED: when the last withdrawal window closes. Also null while
    // CLAIMED when the handover is paused (a withdrawal under review, the event
    // deleted or not ACTIVE).
    ownershipTransfersAt: string | null;
    ownershipTransferredAt: string | null;
}

// POST /api/events/{eventId}/gift/card — the only response with the PIN.
// Reissuing kills the previous token and PIN.
export interface GiftCardResponseDto {
    token: string;
    pin: string; // 6 digits; show once
}

export interface GiftClaimRequestDto {
    pin?: string; // exactly 6 digits
}

// GET /api/gift-claims/{token} — public. 404 for unknown or superseded tokens and deleted events.
export interface GiftClaimPreviewDto {
    eventTitle: string;
    eventSubtitle: string | null;
    // Only for drawing it: uploaderMemberId, anonymousUploaderName, originalFilename and storageKey come back null, metadata {}.
    coverMedia: MediaResponseDto | null;
    giverDisplayName: string;
    recipientLabel: string;
    emailBound: boolean;
    // Signed in: whether this account's email is the recipient's. Null for a visitor with no account.
    callerIsRecipient: boolean | null;
    state: GiftClaimState;
}

// POST /api/gift-claims/{token}/claim. COMPLETED: the caller owns the event now.
// CLAIMED: co-host now, owner at ownershipTransfersAt (null while a withdrawal is under review).
export interface GiftClaimResponseDto {
    // The claimed event, which the caller hosts now.
    eventId: string;
    status: 'COMPLETED' | 'CLAIMED';
    ownershipTransfersAt: string | null;
}

// EventInvitationPreviewDto.gift.
export interface GiftFramingDto {
    giverDisplayName: string;
    recipientLabel: string;
    claimed: boolean;
}

// `details` on a 400/3036. 0 means this wrong PIN locked the card.
export interface GiftPinInvalidDetails {
    attemptsLeft: number;
}

// --- Admin moderation center (Community Guidelines §18) ---
// Mirrors dto/moderation/*. JSON nulls are sent, so nullable means `T | null`.

export type ModerationCaseStatus = 'OPEN' | 'UNDER_REVIEW' | 'CLOSED';
export type ModerationOutcome = 'DISMISSED' | 'ACTION_TAKEN';

export type AdminAuditAction =
    | 'CONTENT_VIEWED'
    | 'CASE_REVIEW_STARTED'
    | 'CASE_DISMISSED'
    | 'CASE_RESOLVED'
    | 'CONTENT_REMOVED'
    | 'MEMBER_REMOVED'
    | 'MEMBER_BANNED'
    | 'BAN_LIFTED'
    | 'ACCOUNT_SUSPENDED'
    | 'ACCOUNT_CREATED'
    | 'ACCOUNT_STATUS_CHANGED'
    | 'ACCOUNT_ROLE_CHANGED'
    | 'ACCOUNT_EMAIL_CHANGED'
    | 'ACCOUNT_DELETED'
    | 'NOTICE_VIEWED'
    | 'NOTICE_ATTACHED'
    | 'NOTICE_CLOSED'
    | 'EVENT_BROWSED'
    | 'EVENT_SUSPENDED'
    | 'EVENT_SUSPENSION_LIFTED'
    | 'EVENT_CLOSED'
    | 'STATEMENT_OF_REASONS_SENT'
    | 'EVENT_STORAGE_GRANTED'
    | 'EVENT_MEMBERS_GRANTED'
    | 'EVENT_MODULE_GRANTED'
    | 'EVENT_MODULE_REVOKED'
    | 'EVENT_MODULE_CONFIG_SET'
    | 'EVENT_MODULE_CONFIG_RESET'
    | 'LANDING_CATEGORY_CREATED'
    | 'LANDING_CATEGORY_UPDATED'
    | 'LANDING_CATEGORY_DELETED'
    | 'LANDING_CATEGORY_EVENT_TYPES_CHANGED'
    | 'EMAIL_SENT'
    | 'APP_REVIEW_UPDATED'
    | 'SITE_NOTICE_CREATED'
    | 'SITE_NOTICE_UPDATED'
    | 'SITE_NOTICE_DELETED'
    | 'CAMPAIGN_LINK_CREATED'
    | 'CAMPAIGN_LINK_RENAMED'
    | 'CAMPAIGN_LINK_DELETED'
    | 'DISCOUNT_CAMPAIGN_CREATED'
    | 'DISCOUNT_CAMPAIGN_UPDATED'
    | 'DISCOUNT_CAMPAIGN_STOPPED'
    | 'DISCOUNT_CAMPAIGN_DELETED'
    | 'ADMIN_DEVICE_PAIRED'
    | 'ADMIN_DEVICE_REVOKED'
    | 'INVITATION_THEME_CREATED'
    | 'INVITATION_THEME_UPDATED'
    | 'INVITATION_THEME_IMAGE_UPLOADED'
    | 'INVITATION_THEME_IMAGE_DELETED'
    | 'INVITATION_FONT_PAIRING_CREATED'
    | 'INVITATION_FONT_PAIRING_UPDATED'
    | 'INVITATION_TEXT_CREATED'
    | 'INVITATION_TEXT_UPDATED'
    | 'INVITATION_TEXT_DELETED'
    | 'QR_CARD_TEMPLATE_DUPLICATED'
    | 'INVIART_COLLECTION_CHANGED'
    | 'EVENT_TYPE_MODULES_SAVED'
    | 'PRICE_SETTINGS_SAVED'
    | 'SHOP_STORE_CREATED'
    | 'SHOP_STORE_UPDATED'
    | 'SHOP_STORE_DELETED'
    | 'SHOP_CATEGORY_CREATED'
    | 'SHOP_CATEGORY_UPDATED'
    | 'SHOP_CATEGORY_DELETED'
    | 'SHOP_CATEGORY_COLLECTIONS_CHANGED'
    | 'OUTREACH_CREATED'
    | 'OUTREACH_UPDATED'
    | 'OUTREACH_DELETED'
    | 'OUTREACH_REQUESTED'
    | 'OUTREACH_REQUEST_APPROVED'
    | 'OUTREACH_REQUEST_DECLINED'
    | 'EVENT_PROVISIONED'
    | 'PLAN_MODULES_CHANGED'
    | 'PLAN_MODULE_CONFIG_CHANGED';

// The statement of reasons sent with every moderation action (Guidelines §22).
export type StatementGround = 'ILLEGAL_CONTENT' | 'GUIDELINES_BREACH';
// One per Guidelines section 3–15, in order; see lib/guidelinesRules.ts.
export type GuidelinesRule =
    | 'ILLEGAL_CONTENT'
    | 'SEXUAL_CONTENT'
    | 'MINORS'
    | 'HARASSMENT'
    | 'HATE_AND_VIOLENCE'
    | 'IMPERSONATION'
    | 'PRIVACY'
    | 'INTELLECTUAL_PROPERTY'
    | 'SPAM'
    | 'COMMERCIAL_USE'
    | 'GIFT_LIST_MISUSE'
    | 'QR_UPLOAD_MISUSE'
    | 'MALICIOUS_TECHNICAL_USE';

// GET /api/admin/moderation/cases?status=&page=&size= (Page<ModerationCaseSummaryDto>).
// decisionId/outcome/decidedAt are set only on CLOSED cases; topReason, firstReportedAt and
// lastReportedAt are null on CLOSED rows.
export interface ModerationCaseSummaryDto {
    targetType: ReportTargetType;
    targetId: string;
    eventId: string;
    eventTitle: string | null;
    reportCount: number;
    topReason: ReportReason | null;
    firstReportedAt: string | null;
    lastReportedAt: string | null;
    status: ModerationCaseStatus;
    decisionId: string | null;
    outcome: ModerationOutcome | null;
    decidedAt: string | null;
}

export interface ModerationReportDto {
    id: string;
    reason: ReportReason;
    description: string | null;
    status: string;
    createdAt: string;
    reporterMemberId: string | null;
    reporterDisplayName: string | null;
    noticeReference: string | null; // set when the report came from a public notice
}

export interface ModerationContentDto {
    text: string | null;
    authorMemberId: string | null;
    authorUserId: string | null;
    authorDisplayName: string | null;
    authorIsHost: boolean;
    media: MediaResponseDto[];
    // A reported voice wish's recording (KAN-219); null for everything else.
    audio: WishAudioDto | null;
    createdAt: string;
}

export interface AllowedActionsDto {
    removeContent: boolean;
    removeMember: boolean;
    banFromEvent: boolean;
    suspendAccount: boolean;
    suspendEvent: boolean; // true while the event exists and isn't suspended, even when the item is gone
}

export interface ModerationDecisionDto {
    id: string;
    targetType: ReportTargetType;
    targetId: string;
    eventId: string;
    outcome: ModerationOutcome;
    contentRemoved: boolean;
    memberRemoved: boolean;
    banned: boolean;
    accountSuspended: boolean;
    eventSuspended: boolean;
    ground: StatementGround | null; // null on dismissals and on decisions before 2026-10-02
    rule: GuidelinesRule | null;
    operationalReason: OperationalCloseReason | null; // set instead of ground and rule on an operational close
    explanation: string | null;
    reportCount: number;
    adminUserId: string;
    note: string | null;
    createdAt: string;
}

export interface EventBanDto {
    id: string;
    eventId: string;
    userId: string;
    decisionId: string | null;
    createdAt: string;
    liftedAt: string | null;
}

// GET /api/admin/moderation/cases/{targetType}/{targetId}. Audit-logs the read.
export interface ModerationCaseDetailDto {
    targetType: ReportTargetType;
    targetId: string;
    eventId: string;
    eventTitle: string | null;
    status: ModerationCaseStatus;
    reports: ModerationReportDto[];
    content: ModerationContentDto | null;
    allowedActions: AllowedActionsDto;
    decisions: ModerationDecisionDto[];
    priorDecisionsAgainstAuthor: ModerationDecisionDto[];
    bans: EventBanDto[];
    eventSuspension: ModerationEventSuspensionDto | null; // set while the case's event is suspended
}

export interface ModerationEventSuspensionDto {
    decisionId: string;
    suspendedAt: string;
    closedAt: string | null; // set once closed: neither lift nor close is offered then
    deletesOn: string; // closed: the purge date. Not closed: the date a close now would set
}

// POST .../decision. 400/3039 when an action does not apply to the target type or the statement
// is missing/partial/out of bounds, 409/5106 when already decided, 5107 host removal, 5108 admin
// suspension, 5110 StoryWall already suspended.
export interface ModerationDecisionRequestDto {
    outcome: ModerationOutcome;
    removeContent: boolean;
    removeMember: boolean;
    banFromEvent: boolean;
    suspendAccount: boolean;
    suspendEvent: boolean;
    // The statement of reasons: all three with any action, all null otherwise (a dismissal sends null).
    ground: StatementGround | null;
    rule: GuidelinesRule | null;
    explanation: string | null; // 20–2000 characters after trimming
    note?: string | null; // max 2000
    // MEMBER cases with removeContent: the content.text the admin saw (member-roles guide §6.2).
    // A mismatch with the stored text is 409 5115. Ignored for other targets.
    expectedContentText?: string | null;
}

// Public content notices (DSA Art. 16). See fe-guides/content-notices-fe-integration.md.
export type NoticeCategory =
    'PERSONAL_DATA_OR_IMAGE' | 'COPYRIGHT' | 'HARASSMENT_OR_HATE' | 'CHILD_SEXUAL_ABUSE' | 'OTHER_ILLEGAL' | 'GUIDELINES_BREACH';
export const NOTICE_CATEGORIES: readonly NoticeCategory[] = [
    'PERSONAL_DATA_OR_IMAGE',
    'COPYRIGHT',
    'HARASSMENT_OR_HATE',
    'CHILD_SEXUAL_ABUSE',
    'OTHER_ILLEGAL',
    'GUIDELINES_BREACH',
];
export type NoticeStatus = 'NEW' | 'ATTACHED' | 'CLOSED';
export type NoticeCloseReason = 'NOT_FOUND' | 'NO_BREACH' | 'ALREADY_HANDLED' | 'SPAM';
export const NOTICE_CLOSE_REASONS: readonly NoticeCloseReason[] = ['NOT_FOUND', 'NO_BREACH', 'ALREADY_HANDLED', 'SPAM'];
// ?status= on the admin list. CLOSED covers ATTACHED and CLOSED notices.
export type NoticeListView = 'NEW' | 'CLOSED';

// POST /api/content-notices (public, no auth). notifierName and notifierEmail are required unless
// category is CHILD_SEXUAL_ABUSE. website is the honeypot: always send ''.
export interface ContentNoticeRequestDto {
    category: NoticeCategory;
    locationText: string; // 10-2000 after trimming
    link?: string | null; // http(s), max 2000
    explanation: string; // 10-5000 after trimming
    notifierName?: string | null; // max 200
    notifierEmail?: string | null; // max 320
    goodFaith: true;
    website?: string; // honeypot
    locale?: string; // max 10; "el..." -> el, anything else -> en
}
export interface ContentNoticeReceiptDto {
    reference: string;
}
export interface ContentNoticeSummaryDto {
    id: string;
    reference: string;
    category: NoticeCategory;
    locationExcerpt: string;
    status: NoticeStatus;
    closeReason: NoticeCloseReason | null;
    outcome: ModerationOutcome | null;
    createdAt: string;
    handledAt: string | null;
}
export interface ContentNoticeDetailDto {
    id: string;
    reference: string;
    category: NoticeCategory;
    locationText: string;
    link: string | null;
    explanation: string;
    notifierName: string | null;
    notifierEmail: string | null;
    locale: string;
    status: NoticeStatus;
    closeReason: NoticeCloseReason | null;
    closeNote: string | null;
    outcome: ModerationOutcome | null;
    handledByUserId: string | null;
    handledAt: string | null;
    createdAt: string;
    // null unless ATTACHED, and null when the attached event was purged.
    attachment: { reportId: string; eventId: string; targetType: ReportTargetType; targetId: string } | null;
}
export interface NoticeEventCandidateDto {
    eventId: string;
    title: string;
    startAt: string | null; // null on a lite event without a date
    primaryHostName: string | null;
    status: EventStatus;
    deleted: boolean;
}
export interface NoticeItemCandidateDto {
    targetType: ReportTargetType;
    targetId: string;
    text: string | null;
    thumbnailUrl: string | null;
    authorDisplayName: string | null;
    createdAt: string;
}
export interface NoticeAttachRequestDto {
    eventId: string;
    targetType: ReportTargetType;
    targetId: string;
}
export interface NoticeCloseRequestDto {
    reason: NoticeCloseReason;
    note?: string | null;
} // note max 2000

// GET /api/admin/audit-log?targetId=&adminUserId=&eventId=&action=&page=&size= (Page, newest first, size ≤ 100).
export interface AdminAuditLogResponseDto {
    id: string;
    adminUserId: string;
    // Null when the admin's account is gone.
    adminEmail: string | null;
    adminName: string | null;
    action: AdminAuditAction;
    targetType: string;
    targetId: string | null;
    eventId: string | null;
    details: Record<string, unknown>;
    ipAddress: string | null;
    createdAt: string;
}

// GET /api/events/{eventId}/theme-presets — what a host may pick for this event:
// not archived, illustrated, offered for its event type. Already in display order
// (the server sorts; there is no sortOrder on this shape).
export interface ThemePresetDto {
    id: string;
    key: string;
    name: LocalizedText; // { el, en }
    backgroundColor: string; // #RRGGBB
    illustrationUrl: string;
    titleColor: string | null; // #RRGGBB; null = ink
    headingFont: EventThemeFontDto | null; // null = the app's fonts
}

// PUT /api/events/{eventId}/theme — null (or omitted) clears the theme.
export interface EventThemeRequestDto {
    presetId: string | null;
}

// PUT /api/events/{eventId}/theme reply — NOT the event detail.
export interface EventThemeResponseDto {
    theme: EventThemeDto | null;
}

// The heading font as an admin preset row carries it.
export interface AdminThemeFontSummaryDto {
    id: string;
    key: string;
    familyName: string;
    fallback: 'serif' | 'sans-serif';
    archived: boolean;
    url: string | null;
}

// /api/admin/theme-presets — the whole catalog, archived and unillustrated included.
export interface AdminThemePresetDto {
    id: string;
    key: string; // immutable after create
    name: LocalizedText;
    backgroundColor: string;
    illustrationUrl: string | null; // null until uploaded; such a preset isn't offered to hosts
    eventTypes: EventTypeConvention[];
    sortOrder: number;
    archived: boolean;
    headingFont: AdminThemeFontSummaryDto | null;
    titleColor: string | null;
}

// POST /api/admin/theme-presets
export interface AdminThemePresetRequestDto {
    key: string;
    name: LocalizedText;
    backgroundColor: string;
    eventTypes: EventTypeConvention[];
    sortOrder: number;
    headingFontId?: string | null;
    titleColor?: string | null;
}

// PATCH /api/admin/theme-presets/{id}. Omitted fields stay as they are; sending `key` is rejected (3002).
export interface AdminThemePresetPatchDto {
    name?: LocalizedText;
    backgroundColor?: string;
    eventTypes?: EventTypeConvention[];
    sortOrder?: number;
    archived?: boolean;
    headingFontId?: string;
    titleColor?: string;
    clearHeadingFont?: boolean;
    clearTitleColor?: boolean;
}

// /api/admin/qr-card-templates — the whole catalog, archived and without artwork included.
export interface AdminQrCardTemplateDto {
    id: string;
    name: LocalizedText;
    eventTypes: EventTypeConvention[];
    sortOrder: number;
    archived: boolean;
    artworkUrl: string | null; // null until uploaded; such a template isn't offered to hosts
    textColor: string;
    headingFont: AdminThemeFontSummaryDto | null;
    codeColor: string;
    centerLogo: boolean;
    layout: QrCardLayoutDto | null; // null = the default layout
    artworkWidth: number | null; // px; null without artwork, or for artwork uploaded before A5 support
}

// POST /api/admin/qr-card-templates
export interface AdminQrCardTemplateRequestDto {
    name: LocalizedText;
    eventTypes: EventTypeConvention[];
    sortOrder: number;
    textColor: string;
    headingFontId?: string | null;
    codeColor: string;
    centerLogo: boolean;
}

// PATCH /api/admin/qr-card-templates/{id}. Omitted fields stay as they are.
export interface AdminQrCardTemplatePatchDto {
    name?: LocalizedText;
    eventTypes?: EventTypeConvention[];
    sortOrder?: number;
    archived?: boolean;
    textColor?: string;
    headingFontId?: string;
    clearHeadingFont?: boolean;
    codeColor?: string;
    centerLogo?: boolean;
    layout?: QrCardLayoutDto; // a full layout replaces the stored one
}

// Which list a font belongs to: the wall's theme presets and QR cards, or Save my date. Set on create, never changes.
export type ThemeFontLibrary = 'WALL' | 'INVITATION';

// /api/admin/theme-fonts?library=
export interface AdminThemeFontDto {
    id: string;
    key: string;
    familyName: string;
    fallback: 'serif' | 'sans-serif';
    library: ThemeFontLibrary;
    archived: boolean;
    url: string | null; // null until a file is uploaded; such a font can't be put on a preset
    presetCount: number;
    // Save my date fonts only: the event types the editor offers it to, sorted. Empty means every type.
    invitationEventTypes: string[];
}

export interface AdminThemeFontRequestDto {
    key: string;
    familyName: string;
    fallback: 'serif' | 'sans-serif';
    library?: ThemeFontLibrary; // WALL when left out
}

export interface AdminThemeFontPatchDto {
    familyName?: string;
    fallback?: 'serif' | 'sans-serif';
    archived?: boolean;
    invitationEventTypes?: string[]; // Save my date fonts only
}

// Why an admin closed an event when no rule was broken (admin-event-management-fe-integration.md §7).
export type OperationalCloseReason = 'HOST_REQUEST' | 'DUPLICATE' | 'PAYMENT_ISSUE' | 'OTHER';

// admin-event-management-fe-integration.md. userId and email are null for a host with no account.
export interface AdminEventHostDto {
    userId: string | null;
    email: string | null;
    displayName: string | null;
    primary: boolean;
}

// GET /api/admin/events (Page<AdminEventSummaryDto>), newest first.
export interface AdminEventSummaryDto {
    id: string;
    title: string | null;
    eventType: string;
    status: EventStatus;
    planCode: string | null;
    startAt: string | null;
    endAt: string | null;
    createdAt: string;
    primaryHost: AdminEventHostDto | null;
    suspendedAt: string | null;
    closedAt: string | null;
    deletedAt: string | null;
}

// GET /api/admin/events/{eventId}/activity — anonymous counts; hour is local "yyyy-MM-ddTHH:00" in `timezone`.
export interface AdminEventActivityDto {
    timezone: string;
    eventStartAt: string | null;
    eventEndAt: string | null;
    generatedAt: string;
    members: { total: number; contributed: number };
    totals: {
        posts: number;
        postMedia: number;
        stories: number;
        storyViews: number;
        galleryUploads: number;
        galleryViaQr: number;
        proUploads: number;
        comments: number;
        reactions: number;
        reactionsByType: { code: string; emoji: string | null; count: number }[];
        wishes: number | null;
        playlist: { suggestions: number; votes: number } | null;
        quizAnswers: number | null;
        rsvp: { attending: number; declined: number } | null;
    };
    removed: { posts: number; stories: number; galleryUploads: number; comments: number; wishes: number };
    hours: AdminEventActivityHour[];
}

export interface AdminEventActivityHour {
    hour: string;
    posts: number;
    stories: number;
    gallery: number;
    wishes: number;
}

export type AdminEventModuleSource = 'PLAN' | 'ADDON' | 'ADMIN_GRANT' | 'NONE';

// GET /api/admin/events/{id}; every grant and revoke answers with it, already updated.
export interface AdminEventDetailDto {
    id: string;
    title: string | null;
    eventType: string;
    status: EventStatus;
    visibility: EventVisibility | null;
    timezone: string | null;
    startAt: string | null;
    endAt: string | null;
    coverageEndsAt: string | null;
    createdAt: string;
    deletedAt: string | null;
    // storageBytes and maxMembers null = unlimited.
    plan: { id: string; code: string; name: string; storageBytes: number | null; maxMembers: number | null; moduleKeys: ModuleKey[] } | null;
    usage: {
        storageBytes: number;
        planStorageBytes: number | null;
        purchasedExtraStorageBytes: number;
        grantedStorageBytes: number;
        storageLimitBytes: number | null; // plan + purchased + granted; null = unlimited
        memberCount: number;
        planMaxMembers: number | null;
        extraMemberSlots: number;
        memberLimit: number | null; // planMaxMembers + extraMemberSlots; null = unlimited
    };
    hosts: AdminEventHostDto[]; // primary host first
    addons: {
        code: string;
        name: string;
        kind: PaidServiceKind;
        grantsModuleKey: string | null;
        grantsStorageBytes: number | null;
        activatedAt: string | null;
    }[];
    // One row per module the event's type supports.
    modules: { moduleKey: ModuleKey; enabled: boolean; source: AdminEventModuleSource }[];
    moduleGrants: { moduleKey: ModuleKey; reason: string; grantedByUserId: string | null; grantedAt: string }[];
    // Every setting an admin may override, for the modules the event's type supports.
    moduleConfigs: AdminEventModuleConfig[];
    // Null unless suspended or closed.
    suspension: { suspendedAt: string; closedAt: string | null; decision: ModerationDecisionDto | null } | null;
}

// A cap (COUNT: a number, null = unlimited), a flag (FLAG: absent counts as off) or a value
// (VALUE: the vendors settings, a number or a list of vendor types, set exactly).
export type ModuleConfigKind = 'COUNT' | 'FLAG' | 'VALUE';

// One module setting of an event: the plan's value, the admin override if any, and what the event gets.
// A cap's override is an extra on top of the plan's; a flag's and a value's replace it.
export interface AdminEventModuleConfig {
    moduleKey: ModuleKey;
    configKey: string;
    kind: ModuleConfigKind;
    planValue: number | boolean | string[] | null;
    effectiveValue: number | boolean | string[] | null;
    override: {
        extra: number | null;
        enabled: boolean | null;
        value: number | string[] | null;
        reason: string;
        setByUserId: string;
        setAt: string;
    } | null;
}

// PUT /api/admin/events/{id}/modules/{moduleKey}/config/{configKey}. extra for a cap, enabled for
// a flag, value for a value; exactly one. A setting of a module the event doesn't have turns that
// module on for the event (an admin grant with the same reason); the plan doesn't change.
export interface AdminModuleConfigOverrideRequestDto {
    extra: number | null;
    enabled: boolean | null;
    value?: number | string[] | null;
    reason: string;
}

// PUT /api/admin/events/{id}/grants/storage. A total, not an increment; 0 removes the grant.
export interface AdminStorageGrantRequestDto {
    grantedStorageBytes: number;
    reason: string;
}

// PUT /api/admin/events/{id}/grants/members. A total, on top of the plan's maxMembers.
export interface AdminMemberGrantRequestDto {
    extraMemberSlots: number;
    reason: string;
}

// POST /api/admin/events/{id}/suspend.
export interface AdminEventSuspendRequestDto {
    ground: StatementGround;
    rule: GuidelinesRule;
    explanation: string;
    note: string | null;
}

// POST /api/admin/events/{id}/close: ground + rule, or operationalReason, never both.
export interface AdminEventCloseRequestDto {
    ground: StatementGround | null;
    rule: GuidelinesRule | null;
    operationalReason: OperationalCloseReason | null;
    explanation: string;
    note: string | null;
}

// --- Partner outreach (outreach-fe-integration.md, 2026-10-30) ---
// Businesses we may approach to become partners, before they apply. Base /api/admin/outreach.
export type OutreachStatus = 'NEW' | 'EMAILED' | 'FOLLOWED_UP' | 'REPLIED' | 'MEETING' | 'PARTNER' | 'DECLINED' | 'NO_RESPONSE';
// The four groups of PartnerRole the console shows.
export type OutreachType = 'VENUES' | 'PLANNERS' | 'PHOTO_VIDEO' | 'SHOPS_DECOR';
export type OutreachPriority = 'A' | 'B' | 'C';
export type OutreachOrigin = 'AGENT' | 'IMPORT' | 'MANUAL';
export type OutreachNoteKind = 'NOTE' | 'STATUS_CHANGE' | 'SYSTEM';

export interface OutreachEmailDto {
    subject: string | null;
    body: string | null;
}

// Dates without a time (lastContactOn, nextFollowupOn) are 'YYYY-MM-DD' in Europe/Athens.
export interface OutreachProspectRowDto {
    id: string;
    name: string;
    kind: PartnerRole;
    type: OutreachType;
    subcategory: string | null;
    city: string;
    area: string | null;
    priority: OutreachPriority;
    status: OutreachStatus;
    outcome: string | null;
    email: string | null;
    instagram: string | null;
    contactForm: string | null;
    phone: string | null;
    lastContactOn: string | null;
    nextFollowupOn: string | null;
    followupDue: boolean;
    updatedAt: string;
}

export interface OutreachNoteDto {
    id: string;
    kind: OutreachNoteKind;
    body: string;
    // The author's display name, or a label such as "Research agent"; null when neither is known.
    authorName: string | null;
    createdAt: string;
}

export interface OutreachProspectDto extends OutreachProspectRowDto {
    website: string | null;
    contactPerson: string | null;
    // Why this business, in English and in Greek. Either may be missing until the weekly agent fills it.
    credibility: string | null;
    fit: string | null;
    credibilityEl: string | null;
    fitEl: string | null;
    sources: string[];
    emailEl: OutreachEmailDto;
    emailEn: OutreachEmailDto;
    origin: OutreachOrigin;
    createdAt: string;
    // Newest first.
    notes: OutreachNoteDto[];
}

export type OutreachStatusCounts = Record<OutreachStatus, number>;

export interface OutreachSummaryDto {
    total: number;
    topPriority: number;
    contacted: number;
    replied: number;
    meetings: number;
    partners: number;
    followupsDue: number;
    byStatus: OutreachStatusCounts;
    // All four types, even when empty.
    byType: { type: OutreachType; total: number; byStatus: OutreachStatusCounts }[];
    byCity: { city: string; total: number; contacted: number }[];
    // Active, with a follow-up date, earliest first, at most 8.
    dueSoon: OutreachProspectRowDto[];
}

// GET /api/admin/outreach/prospects. `sort` is Spring's "field,asc|desc".
export interface OutreachProspectQuery {
    status?: OutreachStatus | null;
    type?: OutreachType | null;
    kind?: PartnerRole | null;
    city?: string | null;
    priority?: OutreachPriority | null;
    q?: string | null;
    due?: boolean;
    page: number;
    size: number;
    sort?: string | null;
}

export interface OutreachProspectCreateRequestDto {
    name: string;
    kind: PartnerRole;
    city: string;
    area?: string | null;
    subcategory?: string | null;
    priority?: OutreachPriority;
    website?: string | null;
    email?: string | null;
    phone?: string | null;
    instagram?: string | null;
    contactForm?: string | null;
    contactPerson?: string | null;
    // English; the El fields are Greek. Set at creation only (max 5000).
    credibility?: string | null;
    fit?: string | null;
    credibilityEl?: string | null;
    fitEl?: string | null;
    sources?: string[];
    emailEl?: OutreachEmailDto;
    emailEn?: OutreachEmailDto;
}

// Marketing asks, an admin decides: ADD carries the business, REMOVE the one to remove.
export type OutreachRequestKind = 'ADD' | 'REMOVE';
export type OutreachRequestStatus = 'PENDING' | 'APPROVED' | 'DECLINED';

// POST /api/admin/outreach/requests -> 201. 409 5192 for an ADD already in the pipeline, 5193 for a REMOVE already waiting.
export interface OutreachRequestCreateDto {
    kind: OutreachRequestKind;
    prospectId?: string;
    proposal?: OutreachProspectCreateRequestDto;
    note: string;
}

export interface OutreachRequestDto {
    id: string;
    kind: OutreachRequestKind;
    status: OutreachRequestStatus;
    // The business to remove, or the one an approved ADD created; null once it is gone.
    prospectId: string | null;
    prospectName: string;
    proposal: OutreachProspectCreateRequestDto | null;
    note: string;
    // Null when the account was deleted.
    requestedBy: string | null;
    requestedAt: string;
    decidedBy: string | null;
    decidedAt: string | null;
    decisionNote: string | null;
}

// Every field optional; an explicit null clears a nullable field.
export interface OutreachProspectUpdateRequestDto {
    status?: OutreachStatus;
    outcome?: string | null;
    priority?: OutreachPriority;
    contactPerson?: string | null;
    lastContactOn?: string | null;
    nextFollowupOn?: string | null;
    website?: string | null;
    email?: string | null;
    phone?: string | null;
    instagram?: string | null;
    contactForm?: string | null;
    area?: string | null;
    subcategory?: string | null;
    emailEl?: OutreachEmailDto;
    emailEn?: OutreachEmailDto;
}

// ---- Price tables (price-tables-fe-integration.md): one per event type. The admin types a few numbers, the server works
// out every price and makes the plans. ----

export type PriceTableProduct =
    'INVITATION' | 'FEED' | 'QR' | 'WISHBOOK' | 'QR_WISHBOOK' | 'INVITATION_QR' | 'INVITATION_BOOK' | 'INVITATION_QR_BOOK' | 'ALL';

export interface PriceTableResponseDto {
    eventType: string;
    // Sent back with every change. An old one answers 409 PRICE_TABLE_STALE.
    version: string;
    // NONE: never saved. OFF_SALE: the old plans were restored, and the rows keep their prices.
    status: 'NONE' | 'ON_SALE' | 'OFF_SALE';
    currency: string;
    months: number;
    // Read back from the plans on sale.
    prices: TypedPricesDto;
    // Every product the type can sell. One with sizes has a row per size, or one without guests.
    rows: PriceTableRowDto[];
    // Every other plan of the type: made by hand, or a size no longer in the table.
    oldPlans: PriceTableOldPlanDto[];
    canRestore: boolean;
    // Codes in use and add-ons that work only on archived plans of the type.
    discountCodes: OldPlansOnlyDto[];
    addons: OldPlansOnlyDto[];
}

export type PriceTableRowStatus = 'LIVE' | 'NO_PRICE' | 'OFF_SALE';

export interface PriceTableRowDto {
    product: PriceTableProduct;
    guests: number | null;
    // null until it first goes on sale.
    code: string | null;
    storageBytes: number | null;
    priceAmountMinor: number | null;
    extensionPriceAmountMinor: number | null;
    // NO_PRICE only: what it cost before its price was cleared.
    lastPriceAmountMinor: number | null;
    status: PriceTableRowStatus;
    paidEvents: number;
}

export interface PriceTableOldPlanDto {
    id: string;
    code: string;
    name: string;
    product: PriceTableProduct | null;
    guests: number | null;
    storageBytes: number | null;
    priceAmountMinor: number | null;
    currency: string | null;
    paidEvents: number;
    onSale: boolean;
    assignable: boolean;
    // Set: restoring brings this one back.
    replacedAt: string | null;
}

// A discount code or add-on limited to plans that are all off sale.
export interface OldPlansOnlyDto {
    id: string;
    code: string;
    name: string | null;
    // Whose code it is; null for the platform's own and for add-ons.
    collaboratorId: string | null;
    planCodes: string[];
}

// What an admin types for one event type: cents, for 12 months. null = not sold.
export interface TypedPricesDto {
    invitationAmountMinor: number | null;
    qrAmountMinor: number | null;
    // One for every product of the type.
    storageBytes: number | null;
    // `from` guests cost `firstAmountMinor`, and every `every` more add `addAmountMinor`, up to `to`. The first two alone: one size.
    feed: {
        from: number | null;
        firstAmountMinor: number | null;
        every: number | null;
        addAmountMinor: number | null;
        // Read back as the last size.
        to: number | null;
    };
}

// The numbers every event type shares.
export interface SharedPricesDto {
    wishbookAmountMinor: number;
    // 0-59, off any two products.
    twoPercent: number;
    // 0-59, off the invitation, QR Photo Upload and Wishbook.
    threePercent: number;
    // 0-59, off the invitation and Social Feed.
    withFeedPercent: number;
    // 1-100: what 12 more months cost, of the price.
    extensionPercent: number;
}

export interface PriceTableRequestDto {
    version: string;
    prices: TypedPricesDto;
}

// GET and PUT /api/admin/price-settings, and the body of its review.
export interface PriceSettingsDto {
    version: number;
    prices: SharedPricesDto;
}

export interface PriceSettingsReviewDto {
    ranges: PriceRangeDto[];
    // The types on sale. Any refusal: nothing can be saved. Their own ranges are empty.
    types: PriceTableReviewDto[];
}

// One price and how it was worked out.
export interface PriceLineDto {
    product: PriceTableProduct;
    guests: number | null;
    // Its products bought apart.
    sumAmountMinor: number;
    // Off the sum, before rounding. 0 for a single product.
    percent: number;
    priceAmountMinor: number;
    extensionPriceAmountMinor: number;
}

export type PriceField =
    | 'INVITATION'
    | 'QR'
    | 'STORAGE'
    | 'FEED_FIRST'
    | 'FEED_STEP'
    | 'FEED_TO'
    | 'WISHBOOK'
    | 'TWO_PRODUCTS'
    | 'THREE_PRODUCTS'
    | 'WITH_FEED'
    | 'EXTENSION';

// Which values work while the others stay as they are: cents, or percent.
export interface PriceRangeDto {
    field: PriceField;
    // null: none works.
    min: number | null;
    // null with a min: no limit.
    max: number | null;
    // Shared numbers: the event types that stop the value typed.
    refusedBy: string[];
}

export interface PriceTableReviewDto {
    eventType: string;
    version: string;
    replacesTable: boolean;
    goesOnSale: PriceTablePlanLineDto[];
    goesOffSale: PriceTablePlanLineDto[];
    // Stays on sale with another price or storage.
    changed: PriceTableChangeDto[];
    // Empty: it can be saved.
    refusals: PriceTableRefusalDto[];
    // Paid events on plans that go off sale, with nothing to upgrade to.
    paidEventsWithoutUpgrade: number;
    discountCodes: OldPlansOnlyDto[];
    addons: OldPlansOnlyDto[];
    // Empty while something is half typed.
    lines: PriceLineDto[];
    // The prices typed only.
    ranges: PriceRangeDto[];
}

export interface PriceTablePlanLineDto {
    code: string;
    // Plans made by hand only.
    name: string | null;
    product: PriceTableProduct | null;
    guests: number | null;
    storageBytes: number | null;
    priceAmountMinor: number | null;
    paidEvents: number;
}

export interface PriceTableValuesDto {
    storageBytes: number | null;
    priceAmountMinor: number | null;
    extensionPriceAmountMinor: number | null;
}

export interface PriceTableChangeDto {
    code: string;
    product: PriceTableProduct;
    guests: number | null;
    // A storage change reaches these too.
    paidEvents: number;
    before: PriceTableValuesDto;
    after: PriceTableValuesDto;
}

export type PriceTableRefusalCode =
    | 'NO_PRICES'
    | 'PRODUCT_NOT_AVAILABLE'
    // `field`: STORAGE, FEED_FIRST, FEED_STEP or FEED_TO.
    | 'INCOMPLETE'
    | 'TOO_MANY_SIZES'
    | 'PRICE_TOO_LOW'
    | 'CAMPAIGN_PRICE_TOO_LOW'
    | 'MUST_COST_MORE'
    | 'NO_OLD_PLANS'
    | 'OLD_PLAN_NOT_SELLABLE';

// What a code doesn't use is null.
export interface PriceTableRefusalDto {
    code: PriceTableRefusalCode;
    eventType: string;
    field: PriceField | null;
    product: PriceTableProduct | null;
    guests: number | null;
    otherProduct: PriceTableProduct | null;
    otherGuests: number | null;
    // The 12 months, or the 12 more.
    kind: 'INITIAL' | 'EXTENSION' | null;
    minimumAmountMinor: number | null;
    currency: string | null;
    campaignName: string | null;
    planCode: string | null;
    problems: PlanProblemDto[] | null;
}
