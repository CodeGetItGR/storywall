// Single source of truth for every backend path. All multi-word segments are
// kebab-case — the integration guide documents camelCase but the backend has
// since flipped every route; reconcile against Swagger (/v3/api-docs) if a
// path here 404s.

import type {
    OutreachProspectQuery,
    OutreachRequestStatus,
    PartnerApplicationStatus,
    RsvpReportType,
    SignupChannel,
    ThemeFontLibrary,
    VendorContactStatus,
} from '@/lib/api/types';
import type { ReadyTextKind } from '@/lib/invitation/readyTexts';

// ?since=&until=, leaving out a bound that isn't set.
function rangeQuery(since?: string | null, until?: string | null): string {
    const params = [since ? `since=${encodeURIComponent(since)}` : null, until ? `until=${encodeURIComponent(until)}` : null].filter(Boolean);
    return params.length ? `?${params.join('&')}` : '';
}

export const endpoints = {
    betaFeedback: {
        bugReports: '/api/bug-reports',
        bugReportById: (id: string) => `/api/bug-reports/${id}`,
        clientErrors: '/api/error-events/client',
        errorEvents: '/api/error-events',
        errorEventById: (id: string) => `/api/error-events/${id}`,
    },
    config: {
        get: '/api/config',
    },

    planTiers: {
        byEventType: (eventType: string) => `/api/plan-tiers?eventType=${encodeURIComponent(eventType)}`,
    },

    // The creation form's theme step, before the event exists.
    themePresets: {
        byEventType: (eventType: string) => `/api/theme-presets?eventType=${encodeURIComponent(eventType)}`,
    },

    // The feed text toolbar's Style menu (KAN-262).
    textStylePresets: '/api/text-style-presets',

    auth: {
        register: '/api/auth/register',
        login: '/api/auth/login',
        refresh: '/api/auth/refresh',
        logout: '/api/auth/logout',
        oauth: (provider: 'GOOGLE' | 'APPLE') => `/api/auth/oauth/${provider}`,
        // Not a Spring route — same path served locally by this Next.js app's
        // own route handler, which reads httpOnly cookies to (re)derive a
        // session. See lib/auth/authCookies.ts.
        session: '/api/auth/session',
        resendVerification: '/api/auth/resend-verification',
        verifyEmail: '/api/auth/verify-email',
        forgotPassword: '/api/auth/forgot-password',
        // The create wizard's 6-digit email code (signed in, unverified).
        emailCode: {
            send: '/api/auth/email-code',
            verify: '/api/auth/email-code/verify',
            email: '/api/auth/email-code/email',
        },
        resetPassword: '/api/auth/reset-password',
    },

    me: {
        profile: '/api/me',
        profilePicture: '/api/me/profile-picture',
        changePassword: '/api/me/change-password',
        events: '/api/me/events',
        guidelinesAcceptance: '/api/me/guidelines-acceptance',
        termsAcceptance: '/api/me/terms-acceptance',
        newsletter: '/api/me/newsletter',
        reviewPrompt: '/api/me/review-prompt',
        reviews: '/api/me/reviews',
        reviewsDismiss: '/api/me/reviews/dismiss',
        businessProfile: '/api/me/business-profile',
        dataExport: '/api/me/data-export',
        deletionRequestOtp: '/api/me/deletion-requests/otp',
        deletionRequests: '/api/me/deletion-requests',
        vendorProfile: '/api/me/vendor-profile',
        vendorProfileLogo: '/api/me/vendor-profile/logo',
        vendorProfileBanner: '/api/me/vendor-profile/banner',
        vendorServices: '/api/me/vendor-profile/services',
        vendorService: (serviceId: string) => `/api/me/vendor-profile/services/${serviceId}`,
        business: '/api/me/business',
        businessEvents: (page: number, size: number) => `/api/me/business/events?page=${page}&size=${size}`,
        businessMessages: '/api/me/business/messages',
        businessInquiries: (page: number, size: number) => `/api/me/business/inquiries?page=${page}&size=${size}`,
        businessInquiry: (id: string) => `/api/me/business/inquiries/${id}`,
    },

    contentNotices: { submit: '/api/content-notices' },

    // Straight from the browser to Spring: no cookie, always 204.
    campaignVisits: { record: '/api/public/campaign-visits' },
    campaignLinks: { target: (shortCode: string) => `/api/public/campaign-links/${shortCode}` },
    linkClicks: { record: '/api/public/link-clicks' },
    invitationVisits: { record: '/api/public/invitation-visits' },

    newsletter: {
        subscribe: '/api/newsletter/subscribe',
        confirm: '/api/newsletter/confirm',
        unsubscribe: '/api/newsletter/unsubscribe',
    },

    partnerProgram: {
        summary: '/api/public/partner-program',
        applications: '/api/public/partner-applications',
    },

    // Read through the app's own cached route (app/api/site-notices), never straight from the browser.
    siteNotices: {
        live: '/api/public/site-notices',
    },

    // Read through the app's own cached route (app/api/discount-campaign), never straight from the browser.
    discountCampaign: {
        live: '/api/public/discount-campaign',
    },

    notifications: {
        list: '/api/notifications',
        byId: (id: string) => `/api/notifications/${id}`,
        unreadCount: '/api/notifications/unread-count',
        read: (id: string) => `/api/notifications/${id}/read`,
        readAll: '/api/notifications/read-all',
    },

    sessions: {
        list: '/api/sessions',
        byId: (id: string) => `/api/sessions/${id}`,
    },

    users: {
        list: '/api/users',
        provisioned: '/api/users/provisioned',
        byId: (id: string) => `/api/users/${id}`,
    },

    events: {
        list: '/api/events',
        byId: (id: string) => `/api/events/${id}`,
        hosts: (eventId: string) => `/api/events/${eventId}/hosts`,
        hostById: (eventId: string, id: string) => `/api/events/${eventId}/hosts/${id}`,
        transferPrimaryHost: (eventId: string, id: string) => `/api/events/${eventId}/hosts/${id}/primary`,
        invitations: (eventId: string) => `/api/events/${eventId}/invitations`,
        hostInvitations: (eventId: string) => `/api/events/${eventId}/host-invitations`,
        qrLinks: (eventId: string) => `/api/events/${eventId}/qr-links`,
        qrLinkStats: (eventId: string) => `/api/events/${eventId}/qr-links/stats`,
        members: (eventId: string) => `/api/events/${eventId}/members`,
        modules: (eventId: string) => `/api/events/${eventId}/modules`,
        themePresets: (eventId: string) => `/api/events/${eventId}/theme-presets`,
        qrCardTemplates: (eventId: string) => `/api/events/${eventId}/qr-card-templates`,
        theme: (eventId: string) => `/api/events/${eventId}/theme`,
        memberRoles: (eventId: string) => `/api/events/${eventId}/member-roles`,
        sessions: (eventId: string) => `/api/events/${eventId}/sessions`,
        rsvps: (eventId: string) => `/api/events/${eventId}/rsvps`,
        invitationVisits: (eventId: string) => `/api/events/${eventId}/invitation-visits`,
        rsvpReport: (eventId: string, reportType: RsvpReportType) =>
            `/api/events/${eventId}/rsvps/report?reportType=${encodeURIComponent(reportType)}`,
        rsvpsExport: (eventId: string, reportType: RsvpReportType) =>
            `/api/events/${eventId}/rsvps/export?reportType=${encodeURIComponent(reportType)}`,
        media: (eventId: string) => `/api/events/${eventId}/media`,
        mediaBatch: (eventId: string) => `/api/events/${eventId}/media/batch`,
        mediaSummary: (eventId: string) => `/api/events/${eventId}/media/summary`,
        mediaArchiveManifest: (eventId: string, variant: string = 'DISPLAY') =>
            `/api/events/${eventId}/media/archive/manifest?variant=${encodeURIComponent(variant)}`,
        mediaArchive: (eventId: string, part: number, variant: string = 'DISPLAY') =>
            `/api/events/${eventId}/media/archive?variant=${encodeURIComponent(variant)}&part=${encodeURIComponent(String(part))}`,
        mediaArchiveSelected: (eventId: string, mediaIds: string[], variant: string = 'DISPLAY') =>
            `/api/events/${eventId}/media/archive/selected?variant=${encodeURIComponent(variant)}&mediaIds=${mediaIds
                .map((id) => encodeURIComponent(id))
                .join(',')}`,
        memberArchive: (eventId: string) => `/api/events/${eventId}/media/member-archive`,
        usage: (eventId: string) => `/api/events/${eventId}/usage`,
        billing: (eventId: string) => `/api/events/${eventId}/billing`,
        addons: (eventId: string) => `/api/events/${eventId}/addons`,
        // A draft's opt-in, primary host only (KAN-82).
        addon: (eventId: string, code: string) => `/api/events/${eventId}/addons/${encodeURIComponent(code)}`,
        giftAccount: (eventId: string) => `/api/events/${eventId}/gift-account`,
        // Gift mode: GET/PUT the handover, POST issues (or reissues) its claim card.
        gift: (eventId: string) => `/api/events/${eventId}/gift`,
        giftCard: (eventId: string) => `/api/events/${eventId}/gift/card`,
        wishbook: (eventId: string) => `/api/events/${eventId}/wishbook`,
        wishbookCount: (eventId: string) => `/api/events/${eventId}/wishbook/count`,
        wishbookMine: (eventId: string) => `/api/events/${eventId}/wishbook/mine`,
        wishbookBook: (eventId: string) => `/api/events/${eventId}/wishbook/book`,
        wishbookBookTexts: (eventId: string) => `/api/events/${eventId}/wishbook/book-texts`,
        // Boy or Girl? quiz (module he_or_she, he-or-she-quiz-fe-integration.md).
        // The guest offer card: 204 means it does not show.
        guestOffer: (eventId: string) => `/api/events/${eventId}/guest-offer`,
        guestOfferClaim: (eventId: string) => `/api/events/${eventId}/guest-offer/claim`,
        guestOfferDismiss: (eventId: string) => `/api/events/${eventId}/guest-offer/dismiss`,
        guestOfferActivity: (eventId: string) => `/api/events/${eventId}/guest-offer/activity`,
        heOrShe: (eventId: string) => `/api/events/${eventId}/he-or-she`,
        feedLayout: (eventId: string) => `/api/events/${eventId}/feed-layout`,
        feedLayoutImages: (eventId: string) => `/api/events/${eventId}/feed-layout/images`,
        feedLayoutImage: (eventId: string, mediaId: string) => `/api/events/${eventId}/feed-layout/images/${encodeURIComponent(mediaId)}`,
        heOrSheAnswers: (eventId: string) => `/api/events/${eventId}/he-or-she/answers`,
        heOrSheSettings: (eventId: string) => `/api/events/${eventId}/he-or-she/settings`,
        heOrSheQuestions: (eventId: string) => `/api/events/${eventId}/he-or-she/questions`,
        heOrSheQuestion: (eventId: string, questionId: string) => `/api/events/${eventId}/he-or-she/questions/${questionId}`,
        heOrSheResults: (eventId: string) => `/api/events/${eventId}/he-or-she/results`,
        // Quiz & Polls (module quiz_polls, quiz-polls-fe-integration.md).
        quizPolls: (eventId: string) => `/api/events/${eventId}/quiz-polls`,
        quizPollsAnswer: (eventId: string, questionId: string) => `/api/events/${eventId}/quiz-polls/questions/${questionId}/answer`,
        quizPollsSettings: (eventId: string) => `/api/events/${eventId}/quiz-polls/settings`,
        quizPollsClose: (eventId: string) => `/api/events/${eventId}/quiz-polls/close`,
        quizPollsQuestions: (eventId: string) => `/api/events/${eventId}/quiz-polls/questions`,
        quizPollsQuestion: (eventId: string, questionId: string) => `/api/events/${eventId}/quiz-polls/questions/${questionId}`,
        quizPollsResults: (eventId: string) => `/api/events/${eventId}/quiz-polls/results`,
        checkout: (eventId: string) => `/api/events/${eventId}/checkout`,
        partnerBrandingAcceptance: (eventId: string) => `/api/events/${eventId}/partner-branding/acceptance`,
        partnerBrandingDecline: (eventId: string) => `/api/events/${eventId}/partner-branding/decline`,
        checkoutCodePreview: (eventId: string) => `/api/events/${eventId}/checkout/preview-code`,
        upgradeCheckout: (eventId: string) => `/api/events/${eventId}/upgrade-checkout`,
        upgradeOptions: (eventId: string) => `/api/events/${eventId}/upgrade-options`,
        storageCheckout: (eventId: string) => `/api/events/${eventId}/storage-checkout`,
        addonCheckout: (eventId: string) => `/api/events/${eventId}/addon-checkout`,
        extensionOptions: (eventId: string) => `/api/events/${eventId}/extension-options`,
        extensionCheckout: (eventId: string) => `/api/events/${eventId}/extension-checkout`,
        withdrawalPreview: (eventId: string) => `/api/events/${eventId}/withdrawal-preview`,
        // GET (history) and POST (submit) both hit this same path.
        withdrawals: (eventId: string) => `/api/events/${eventId}/withdrawals`,
        // One upgrade (with every newer one), storage pack or extension; the event stays.
        orderWithdrawalPreview: (eventId: string, orderId: string) => `/api/events/${eventId}/orders/${orderId}/withdrawal-preview`,
        orderWithdrawals: (eventId: string, orderId: string) => `/api/events/${eventId}/orders/${orderId}/withdrawals`,
        // Settles the order now if its payment went through but the webhook hasn't arrived.
        orderSync: (eventId: string, orderId: string) => `/api/events/${eventId}/orders/${orderId}/sync`,
        quote: (eventId: string) => `/api/events/${eventId}/quote`,
        deletionRequests: (eventId: string) => `/api/events/${eventId}/deletion-requests`,
        deletionRequestOtp: (eventId: string) => `/api/events/${eventId}/deletion-requests/otp`,
        posts: (eventId: string) => `/api/events/${eventId}/posts`,
        stream: (eventId: string, token: string) => `/api/events/${eventId}/stream?token=${encodeURIComponent(token)}`,
        streamToken: (eventId: string) => `/api/events/${eventId}/stream-token`,
        stories: (eventId: string) => `/api/events/${eventId}/stories`,
        playlistSuggestions: (eventId: string) => `/api/events/${eventId}/playlist-suggestions`,
        playlistSuggestionsLeaderboard: (eventId: string) => `/api/events/${eventId}/playlist-suggestions/leaderboard`,
        playlistSuggestionPlayed: (eventId: string, id: string) => `/api/events/${eventId}/playlist-suggestions/${id}/played`,
        // Vendors in the event.
        vendors: (eventId: string) => `/api/events/${eventId}/vendors`,
        vendorLinks: (eventId: string) => `/api/events/${eventId}/vendors/links`,
        vendorLinkReset: (eventId: string, vendorType: string) => `/api/events/${eventId}/vendors/links/${encodeURIComponent(vendorType)}/reset`,
        vendorMe: (eventId: string) => `/api/events/${eventId}/vendors/me`,
        vendorInquiries: (eventId: string, vendorId: string) => `/api/events/${eventId}/vendors/${vendorId}/inquiries`,
        partnerBrandingInquiries: (eventId: string) => `/api/events/${eventId}/partner-branding/inquiries`,
        printPicks: (eventId: string) => `/api/events/${eventId}/print-picks`,
        hostPrintList: (eventId: string, vendorId: string) => `/api/events/${eventId}/print-lists/host?vendorId=${encodeURIComponent(vendorId)}`,
        hostPrintItems: (eventId: string) => `/api/events/${eventId}/print-lists/host/items`,
        printItem: (eventId: string, itemId: string) => `/api/events/${eventId}/print-lists/items/${itemId}`,
        vendorPrintsIncluded: (eventId: string) => `/api/events/${eventId}/vendors/me/prints-included`,
        vendorSneakPeek: (eventId: string) => `/api/events/${eventId}/vendors/me/sneak-peek`,
        vendorReach: (eventId: string) => `/api/events/${eventId}/vendors/me/reach`,
        contentViews: (eventId: string) => `/api/events/${eventId}/views`,
        printListArchiveManifest: (eventId: string, listId: string) => `/api/events/${eventId}/print-lists/${listId}/archive/manifest`,
        printListArchive: (eventId: string, listId: string, part: number) => `/api/events/${eventId}/print-lists/${listId}/archive?part=${part}`,
        vendorById: (eventId: string, vendorId: string) => `/api/events/${eventId}/vendors/${vendorId}`,
        vendorClicks: (eventId: string, vendorId: string) => `/api/events/${eventId}/vendors/${vendorId}/clicks`,
    },

    // Public preview; the claim needs a verified, non-guest account.
    giftClaims: {
        preview: (token: string) => `/api/gift-claims/${token}`,
        claim: (token: string) => `/api/gift-claims/${token}/claim`,
    },

    eventHosts: {
        create: '/api/event-hosts',
        byId: (id: string) => `/api/event-hosts/${id}`,
    },

    eventInvitations: {
        byId: (id: string) => `/api/event-invitations/${id}`,
        accept: (inviteToken: string) => `/api/event-invitations/${inviteToken}/accept`,
        preview: (inviteToken: string) => `/api/event-invitations/${inviteToken}/preview`,
    },

    // Save my date drafts (guestwall-be InvitationDraftController).
    invitationDrafts: {
        root: '/api/invitation-drafts',
        byId: (id: string) => `/api/invitation-drafts/${id}`,
        images: (id: string) => `/api/invitation-drafts/${id}/images`,
        claim: (id: string) => `/api/invitation-drafts/${id}/claim`,
        event: (id: string) => `/api/invitation-drafts/${id}/event`,
        publish: (id: string) => `/api/invitation-drafts/${id}/publish`,
        publication: (id: string) => `/api/invitation-drafts/${id}/publication`,
    },

    // Invitations designed before there is an event (guestwall-be InvitationTrialController).
    invitationTrials: {
        root: '/api/invitation-trials',
        byId: (id: string) => `/api/invitation-trials/${id}`,
        images: (id: string) => `/api/invitation-trials/${id}/images`,
        claim: (id: string) => `/api/invitation-trials/${id}/claim`,
    },

    // The font pairings the invitation editor offers for an event type (guestwall-be InvitationCatalogueController).
    invitationTypographyPresets: (eventType: string) => `/api/invitation-typography-presets?eventType=${encodeURIComponent(eventType)}`,

    // The ready-made texts the feed offers for an event type, in one language (KAN-341); photo prompts with
    // kind=PHOTO_PROMPT (KAN-344). Invitation texts keep the URL without a kind. guestwall-be InvitationCatalogueController.
    invitationTexts: (eventType: string, language: string, kind: ReadyTextKind = 'INVITATION') =>
        `/api/invitation-texts?eventType=${encodeURIComponent(eventType)}&language=${encodeURIComponent(language)}${kind === 'INVITATION' ? '' : `&kind=${kind}`}`,

    // Whether an invitation link is free (guestwall-be InvitationPublicationController).
    invitationSlugs: {
        availability: (slug: string) => `/api/invitation-slugs/availability?slug=${encodeURIComponent(slug)}`,
    },

    wishbook: {
        byId: (id: string) => `/api/wishbook/${id}`,
        highlight: (id: string) => `/api/wishbook/${id}/highlight`,
    },

    qrLinks: {
        byId: (id: string) => `/api/qr-links/${id}`,
        revoke: (id: string) => `/api/qr-links/${id}/revoke`,
        resolve: (token: string) => `/api/qr/${token}`,
        media: (token: string) => `/api/qr/${token}/media`,
        mediaBatch: (token: string) => `/api/qr/${token}/media/batch`,
        wishes: (token: string) => `/api/qr/${token}/wishes`,
    },

    // The event's feed for a guest with no account, behind its join link (KAN-243, KAN-246).
    publicFeed: {
        view: (token: string) => `/api/public/feed/${encodeURIComponent(token)}`,
        rsvp: (token: string) => `/api/public/feed/${encodeURIComponent(token)}/rsvp`,
        heOrShe: (token: string) => `/api/public/feed/${encodeURIComponent(token)}/he-or-she`,
    },

    partners: {
        me: '/api/partners/me',
    },

    eventMembers: {
        create: '/api/event-members',
        byId: (id: string) => `/api/event-members/${id}`,
        claim: (id: string) => `/api/event-members/${id}/claim`,
        demoAvatar: (id: string) => `/api/event-members/${id}/demo-avatar`,
        role: (id: string) => `/api/event-members/${id}/role`,
        roleLock: (id: string) => `/api/event-members/${id}/role-lock`,
    },

    eventSessions: {
        create: '/api/event-sessions',
        byId: (id: string) => `/api/event-sessions/${id}`,
    },

    rsvps: {
        create: '/api/rsvps',
        byId: (id: string) => `/api/rsvps/${id}`,
        sessionResponses: (rsvpId: string) => `/api/rsvps/${rsvpId}/session-responses`,
        // DELETE: the host keeps a reply marked as a possible duplicate.
        duplicateMark: (id: string) => `/api/rsvps/${id}/duplicate-mark`,
    },

    rsvpSessionResponses: {
        create: '/api/rsvp-session-responses',
        byId: (id: string) => `/api/rsvp-session-responses/${id}`,
    },

    medias: {
        byId: (id: string) => `/api/medias/${id}`,
        original: (id: string) => `/api/medias/${id}/original`,
    },

    posts: {
        byId: (id: string) => `/api/posts/${id}`,
        create: '/api/posts',
        comments: (postId: string) => `/api/posts/${postId}/comments`,
        reactions: (postId: string) => `/api/posts/${postId}/reactions`,
        media: (postId: string) => `/api/posts/${postId}/media`,
        translation: (postId: string, lang: string) => `/api/posts/${postId}/translation?lang=${encodeURIComponent(lang)}`,
    },

    comments: {
        create: '/api/comments',
        byId: (id: string) => `/api/comments/${id}`,
        translation: (commentId: string, lang: string) => `/api/comments/${commentId}/translation?lang=${encodeURIComponent(lang)}`,
    },

    reactions: {
        create: '/api/reactions',
        byId: (id: string) => `/api/reactions/${id}`,
    },

    stories: {
        create: '/api/stories',
        batch: '/api/stories/batch',
        byId: (id: string) => `/api/stories/${id}`,
        views: (id: string) => `/api/stories/${id}/views`,
    },

    playlistSuggestions: {
        create: '/api/playlist-suggestions',
        byId: (id: string) => `/api/playlist-suggestions/${id}`,
        votes: (suggestionId: string) => `/api/playlist-suggestions/${suggestionId}/votes`,
    },

    playlistVotes: {
        create: '/api/playlist-votes',
        byId: (id: string) => `/api/playlist-votes/${id}`,
    },

    postMedias: {
        create: '/api/post-medias',
    },

    adminModeration: {
        cases: '/api/admin/moderation/cases',
        case: (targetType: string, targetId: string) => `/api/admin/moderation/cases/${targetType}/${targetId}`,
        review: (targetType: string, targetId: string) => `/api/admin/moderation/cases/${targetType}/${targetId}/review`,
        decision: (targetType: string, targetId: string) => `/api/admin/moderation/cases/${targetType}/${targetId}/decision`,
        ban: (banId: string) => `/api/admin/moderation/bans/${banId}`,
        eventSuspension: (eventId: string) => `/api/admin/moderation/event-suspensions/${eventId}`,
        closeEventSuspension: (eventId: string) => `/api/admin/moderation/event-suspensions/${eventId}/close`,
        auditLog: '/api/admin/audit-log',
        notices: '/api/admin/moderation/notices',
        notice: (id: string) => `/api/admin/moderation/notices/${id}`,
        noticeEvents: (id: string) => `/api/admin/moderation/notices/${id}/events`,
        noticeItems: (id: string, eventId: string) => `/api/admin/moderation/notices/${id}/events/${eventId}/items`,
        noticeAttach: (id: string) => `/api/admin/moderation/notices/${id}/attach`,
        noticeClose: (id: string) => `/api/admin/moderation/notices/${id}/close`,
    },

    auditLogs: {
        list: '/api/audit-logs',
        byId: (id: string) => `/api/audit-logs/${id}`,
    },

    reports: {
        list: '/api/reports',
        create: '/api/reports',
        byId: (id: string) => `/api/reports/${id}`,
    },

    telemetryEvents: {
        list: '/api/telemetry-events',
        byId: (id: string) => `/api/telemetry-events/${id}`,
    },

    platformFeatureFlags: {
        list: '/api/platform-feature-flags',
        byId: (id: string) => `/api/platform-feature-flags/${id}`,
    },

    admin: {
        metrics: {
            snapshot: '/api/admin/metrics',
            calendar: (since: string, until: string) =>
                `/api/admin/metrics/calendar?since=${encodeURIComponent(since)}&until=${encodeURIComponent(until)}`,
            calendarDayEvents: (date: string, page: number, size: number) =>
                `/api/admin/metrics/calendar/${encodeURIComponent(date)}/events?page=${encodeURIComponent(String(page))}&size=${encodeURIComponent(String(size))}`,
            timeline: (weeks: number) => `/api/admin/metrics/timeline?weeks=${encodeURIComponent(String(weeks))}`,
            costSummary: '/api/admin/metrics/cost-summary',
            funnel: (since?: string | null, until?: string | null, channel?: SignupChannel | null) => {
                const params = [
                    since ? `since=${encodeURIComponent(since)}` : null,
                    until ? `until=${encodeURIComponent(until)}` : null,
                    channel ? `channel=${channel}` : null,
                ].filter(Boolean);
                return `/api/admin/metrics/funnel${params.length ? `?${params.join('&')}` : ''}`;
            },
            funnelCohorts: (weeks: number, channel?: SignupChannel | null) =>
                `/api/admin/metrics/funnel/cohorts?weeks=${encodeURIComponent(String(weeks))}${channel ? `&channel=${channel}` : ''}`,
            funnelChannels: (since?: string | null, until?: string | null) => {
                const params = [since ? `since=${encodeURIComponent(since)}` : null, until ? `until=${encodeURIComponent(until)}` : null].filter(
                    Boolean,
                );
                return `/api/admin/metrics/funnel/channels${params.length ? `?${params.join('&')}` : ''}`;
            },
            linkClicks: (since?: string | null, until?: string | null) => {
                const params = [since ? `since=${encodeURIComponent(since)}` : null, until ? `until=${encodeURIComponent(until)}` : null].filter(
                    Boolean,
                );
                return `/api/admin/metrics/link-clicks${params.length ? `?${params.join('&')}` : ''}`;
            },
            visitors: (since?: string | null, until?: string | null, fresh = false) => {
                const params = [
                    since ? `since=${encodeURIComponent(since)}` : null,
                    until ? `until=${encodeURIComponent(until)}` : null,
                    fresh ? 'fresh=true' : null,
                ].filter(Boolean);
                return `/api/admin/metrics/visitors${params.length ? `?${params.join('&')}` : ''}`;
            },
            moduleUsage: (filters: { since: string | null; until: string | null; eventTypeKey: string; planCode: string }) => {
                const params = new URLSearchParams();
                if (filters.since) params.set('since', filters.since);
                if (filters.until) params.set('until', filters.until);
                if (filters.eventTypeKey) params.set('eventTypeKey', filters.eventTypeKey);
                if (filters.planCode) params.set('planCode', filters.planCode);
                const query = params.toString();
                return `/api/admin/metrics/module-usage${query ? `?${query}` : ''}`;
            },
            translations: (range: { since: string | null; until: string | null }) => {
                const params = new URLSearchParams();
                if (range.since) params.set('since', range.since);
                if (range.until) params.set('until', range.until);
                const query = params.toString();
                return `/api/admin/metrics/translations${query ? `?${query}` : ''}`;
            },
        },
        orders: {
            list: '/api/admin/orders',
            byId: (orderId: string) => `/api/admin/orders/${orderId}`,
            settle: (orderId: string) => `/api/admin/orders/${orderId}/settle`,
        },
        billing: {
            accountingExport: (from: string, to: string) =>
                `/api/admin/billing/accounting-export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        },
        webhooks: {
            unprocessed: '/api/admin/webhooks/unprocessed',
            replay: (provider: string, providerEventId: string) =>
                `/api/admin/webhooks/${encodeURIComponent(provider)}/${encodeURIComponent(providerEventId)}/replay`,
        },
        notifications: {
            sweep: '/api/admin/notifications/sweep',
        },
        withdrawals: {
            list: '/api/admin/withdrawals',
            release: (requestId: string) => `/api/admin/withdrawals/${requestId}/release`,
        },
        planTiers: {
            list: '/api/admin/plan-tiers',
            byId: (id: string) => `/api/admin/plan-tiers/${id}`,
            modules: (id: string) => `/api/admin/plan-tiers/${id}/modules`,
            moduleConfig: (id: string, moduleKey: string) => `/api/admin/plan-tiers/${id}/modules/${encodeURIComponent(moduleKey)}`,
            duplicate: (id: string) => `/api/admin/plan-tiers/${id}/duplicate`,
            coverageOptions: (id: string) => `/api/admin/plan-tiers/${id}/coverage-options`,
            coverageOption: (id: string, optionId: string) => `/api/admin/plan-tiers/${id}/coverage-options/${optionId}`,
        },
        priceTables: {
            byEventType: (eventTypeKey: string) => `/api/admin/price-tables/${encodeURIComponent(eventTypeKey)}`,
            review: (eventTypeKey: string) => `/api/admin/price-tables/${encodeURIComponent(eventTypeKey)}/review`,
            restoreOldPlans: (eventTypeKey: string) => `/api/admin/price-tables/${encodeURIComponent(eventTypeKey)}/restore-old-plans`,
        },
        // The numbers every event type shares.
        priceSettings: {
            current: '/api/admin/price-settings',
            review: '/api/admin/price-settings/review',
        },
        eventTypes: {
            modules: (eventTypeKey: string) => `/api/admin/event-types/${encodeURIComponent(eventTypeKey)}/modules`,
            moduleChoices: (eventTypeKey: string) => `/api/admin/event-types/${encodeURIComponent(eventTypeKey)}/modules/choices`,
            module: (eventTypeKey: string, moduleKey: string) =>
                `/api/admin/event-types/${encodeURIComponent(eventTypeKey)}/modules/${encodeURIComponent(moduleKey)}`,
        },
        paidServices: {
            list: '/api/admin/paid-services',
            byId: (id: string) => `/api/admin/paid-services/${id}`,
        },
        reactionTypes: {
            list: '/api/admin/reaction-types',
            byId: (id: string) => `/api/admin/reaction-types/${id}`,
        },
        themePresets: {
            list: '/api/admin/theme-presets',
            byId: (id: string) => `/api/admin/theme-presets/${id}`,
            illustration: (id: string) => `/api/admin/theme-presets/${id}/illustration`,
        },
        invitationFontPairings: {
            list: '/api/admin/invitation-typography-presets',
            byId: (id: string) => `/api/admin/invitation-typography-presets/${id}`,
        },
        invitationTexts: {
            list: '/api/admin/invitation-texts',
            byId: (id: string) => `/api/admin/invitation-texts/${id}`,
        },
        invitationThemes: {
            list: '/api/admin/invitation-themes',
            byId: (id: string) => `/api/admin/invitation-themes/${id}`,
            duplicate: (id: string) => `/api/admin/invitation-themes/${id}/duplicate`,
            feedDocument: (id: string) => `/api/admin/invitation-themes/${id}/feed-document`,
            assets: (id: string) => `/api/admin/invitation-themes/${id}/assets`,
            asset: (id: string, assetId: string) => `/api/admin/invitation-themes/${id}/assets/${encodeURIComponent(assetId)}`,
        },
        qrCardTemplates: {
            list: '/api/admin/qr-card-templates',
            byId: (id: string) => `/api/admin/qr-card-templates/${id}`,
            artwork: (id: string) => `/api/admin/qr-card-templates/${id}/artwork`,
            duplicate: (id: string) => `/api/admin/qr-card-templates/${id}/duplicate`,
        },
        themeFonts: {
            list: '/api/admin/theme-fonts',
            // The wall's list is the default; Save my date's needs its library named.
            listIn: (library: ThemeFontLibrary) => (library === 'WALL' ? '/api/admin/theme-fonts' : `/api/admin/theme-fonts?library=${library}`),
            byId: (id: string) => `/api/admin/theme-fonts/${id}`,
            file: (id: string) => `/api/admin/theme-fonts/${id}/file`,
        },
        textStylePresets: {
            list: '/api/admin/text-style-presets',
            byId: (id: string) => `/api/admin/text-style-presets/${id}`,
        },
        memberRoles: {
            collection: '/api/admin/member-roles',
            list: (eventTypeKey: string) => `/api/admin/member-roles?eventTypeKey=${encodeURIComponent(eventTypeKey)}`,
            byId: (id: string) => `/api/admin/member-roles/${id}`,
            retire: (id: string) => `/api/admin/member-roles/${id}/retire`,
            unretire: (id: string) => `/api/admin/member-roles/${id}/unretire`,
        },
        blockedTerms: {
            collection: '/api/admin/blocked-terms',
            byId: (id: string) => `/api/admin/blocked-terms/${id}`,
        },
        partnerApplications: {
            list: ({ status, page, size }: { status: PartnerApplicationStatus | null; page: number; size: number }) => {
                const params = new URLSearchParams({ page: String(page), size: String(size) });
                if (status) params.set('status', status);
                return `/api/admin/partner-applications?${params.toString()}`;
            },
            byId: (id: string) => `/api/admin/partner-applications/${id}`,
            approve: (id: string) => `/api/admin/partner-applications/${id}/approve`,
            decline: (id: string) => `/api/admin/partner-applications/${id}/decline`,
        },
        collaborators: {
            list: '/api/admin/collaborators',
            byId: (id: string) => `/api/admin/collaborators/${id}`,
            businessDetails: (id: string) => `/api/admin/collaborators/${id}/business-details`,
            viesCheck: (id: string) => `/api/admin/collaborators/${id}/vies-check`,
            commissionTiers: (id: string) => `/api/admin/collaborators/${id}/commission-tiers`,
            codes: (id: string) => `/api/admin/collaborators/${id}/codes`,
            linkCode: (id: string) => `/api/admin/collaborators/${id}/codes/link`,
            earnings: (id: string) => `/api/admin/collaborators/${id}/earnings`,
            branding: (id: string) => `/api/admin/collaborators/${id}/branding`,
            brandingImage: (id: string, kind: 'logo' | 'cover') => `/api/admin/collaborators/${id}/branding/${kind}`,
            brandingEnable: (id: string) => `/api/admin/collaborators/${id}/branding/enable`,
            brandingDisable: (id: string) => `/api/admin/collaborators/${id}/branding/disable`,
        },
        partnerBrandingReport: ({ from, to }: { from?: string; to?: string }) => {
            const params = new URLSearchParams();
            if (from) params.set('from', from);
            if (to) params.set('to', to);
            const query = params.toString();
            return `/api/admin/partner-branding/report${query ? `?${query}` : ''}`;
        },
        collaborationCodes: {
            byId: (id: string) => `/api/admin/collaboration-codes/${id}`,
        },
        guestOffer: '/api/admin/guest-offer',
        guestOfferStats: '/api/admin/guest-offer/stats',
        discountCodes: {
            list: '/api/admin/discount-codes',
            options: '/api/admin/discount-codes/options',
            byId: (id: string) => `/api/admin/discount-codes/${id}`,
            redemptionVoid: (eventId: string) => `/api/admin/discount-codes/events/${eventId}/redemption/void`,
        },
        collaborationEarnings: {
            markPaid: '/api/admin/collaboration-earnings/mark-paid',
        },
        platformModules: {
            list: '/api/admin/platform-modules',
            byKey: (moduleKey: string) => `/api/admin/platform-modules/${moduleKey}`,
        },
        demoEvents: {
            list: '/api/admin/demo-events',
            byType: (eventTypeKey: string) => `/api/admin/demo-events/${encodeURIComponent(eventTypeKey)}`,
        },
        platformEventTypes: {
            list: '/api/admin/platform-event-types',
            byKey: (eventTypeKey: string) => `/api/admin/platform-event-types/${eventTypeKey}`,
            image: (eventTypeKey: string) => `/api/admin/platform-event-types/${eventTypeKey}/image`,
        },
        landingCategories: {
            list: '/api/admin/landing-categories',
            byId: (id: string) => `/api/admin/landing-categories/${id}`,
            eventTypes: (id: string) => `/api/admin/landing-categories/${id}/event-types`,
        },
        siteNotices: {
            list: '/api/admin/site-notices',
            byId: (id: string) => `/api/admin/site-notices/${id}`,
        },
        devices: {
            list: '/api/admin/devices',
            byId: (id: string) => `/api/admin/devices/${id}`,
            testNotification: (id: string) => `/api/admin/devices/${id}/test-notification`,
        },
        campaignLinks: {
            byId: (id: string) => `/api/admin/campaign-links/${id}`,
        },
        campaigns: {
            list: (since?: string | null, until?: string | null) => `/api/admin/campaigns${rangeQuery(since, until)}`,
            create: '/api/admin/campaigns',
            detail: (id: string, since?: string | null, until?: string | null) => `/api/admin/campaigns/${id}${rangeQuery(since, until)}`,
            byId: (id: string) => `/api/admin/campaigns/${id}`,
            archive: (id: string) => `/api/admin/campaigns/${id}/archive`,
            unarchive: (id: string) => `/api/admin/campaigns/${id}/unarchive`,
            stop: (id: string) => `/api/admin/campaigns/${id}/stop`,
            links: (id: string) => `/api/admin/campaigns/${id}/links`,
        },
        vendorMessages: {
            list: ({ status, page, size }: { status: VendorContactStatus | null; page: number; size: number }) =>
                `/api/admin/vendor-messages?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page), size: String(size) })}`,
            byId: (id: string) => `/api/admin/vendor-messages/${id}`,
        },
        outreach: {
            prospects: (query: OutreachProspectQuery) => {
                const params = new URLSearchParams({ page: String(query.page), size: String(query.size) });
                if (query.status) params.set('status', query.status);
                if (query.type) params.set('type', query.type);
                if (query.kind) params.set('kind', query.kind);
                if (query.city) params.set('city', query.city);
                if (query.priority) params.set('priority', query.priority);
                if (query.q) params.set('q', query.q);
                if (query.due) params.set('due', 'true');
                if (query.sort) params.set('sort', query.sort);
                return `/api/admin/outreach/prospects?${params.toString()}`;
            },
            create: '/api/admin/outreach/prospects',
            byId: (id: string) => `/api/admin/outreach/prospects/${encodeURIComponent(id)}`,
            notes: (id: string) => `/api/admin/outreach/prospects/${encodeURIComponent(id)}/notes`,
            summary: '/api/admin/outreach/summary',
            requests: {
                list: (status: OutreachRequestStatus | null, page = 0, size = 50) => {
                    const params = new URLSearchParams({ page: String(page), size: String(size) });
                    if (status) params.set('status', status);
                    return `/api/admin/outreach/requests?${params.toString()}`;
                },
                create: '/api/admin/outreach/requests',
                pendingCount: '/api/admin/outreach/requests/pending-count',
                approve: (id: string) => `/api/admin/outreach/requests/${encodeURIComponent(id)}/approve`,
                decline: (id: string) => `/api/admin/outreach/requests/${encodeURIComponent(id)}/decline`,
            },
        },
        inviart: {
            collections: '/api/admin/inviart/collections',
            collection: (eventType: string) => `/api/admin/inviart/collections/${encodeURIComponent(eventType)}`,
        },
        appReviews: {
            list: '/api/admin/app-reviews',
            byId: (id: string) => `/api/admin/app-reviews/${id}`,
        },
        users: {
            planTier: (userId: string) => `/api/admin/users/${userId}/plan-tier`,
            emails: {
                templates: (userId: string) => `/api/admin/users/${userId}/emails/templates`,
                preview: (userId: string) => `/api/admin/users/${userId}/emails/preview`,
                send: (userId: string) => `/api/admin/users/${userId}/emails/send`,
            },
        },
        events: {
            provision: '/api/admin/events',
            welcomePreview: '/api/admin/events/welcome-preview',
            list: '/api/admin/events',
            byId: (eventId: string) => `/api/admin/events/${eventId}`,
            storageGrant: (eventId: string) => `/api/admin/events/${eventId}/grants/storage`,
            memberGrant: (eventId: string) => `/api/admin/events/${eventId}/grants/members`,
            moduleGrant: (eventId: string, moduleKey: string) => `/api/admin/events/${eventId}/grants/modules/${encodeURIComponent(moduleKey)}`,
            moduleConfig: (eventId: string, moduleKey: string, configKey: string) =>
                `/api/admin/events/${eventId}/modules/${encodeURIComponent(moduleKey)}/config/${encodeURIComponent(configKey)}`,
            moduleConfigReset: (eventId: string, moduleKey: string, configKey: string) =>
                `/api/admin/events/${eventId}/modules/${encodeURIComponent(moduleKey)}/config/${encodeURIComponent(configKey)}/reset`,
            suspend: (eventId: string) => `/api/admin/events/${eventId}/suspend`,
            close: (eventId: string) => `/api/admin/events/${eventId}/close`,
            planTier: (eventId: string) => `/api/admin/events/${eventId}/plan-tier`,
            addon: (eventId: string, code: string) => `/api/admin/events/${eventId}/addons/${encodeURIComponent(code)}`,
            collaborationRedemptionVoid: (eventId: string) => `/api/admin/events/${eventId}/collaboration-redemption/void`,
            partnerBranding: (eventId: string) => `/api/admin/events/${eventId}/partner-branding`,
            vendors: (eventId: string) => `/api/admin/events/${eventId}/vendors`,
            activity: (eventId: string) => `/api/admin/events/${eventId}/activity`,
        },
    },

    // Which INVIART collection each occasion shows; read by our server only.
    inviart: {
        collections: '/api/inviart/collections',
    },

    checkout: {
        previewCode: '/api/checkout/preview-code',
    },

    // Public. The current version, or one version; locale falls back to en.
    legal: {
        withdrawalTerms: ({ version, locale }: { version?: string | null; locale: string }) =>
            `/api/legal/withdrawal-terms${version ? `/${encodeURIComponent(version)}` : ''}?locale=${encodeURIComponent(locale)}`,
        communityGuidelines: ({ version, locale }: { version?: string | null; locale: string }) =>
            `/api/legal/community-guidelines${version ? `/${encodeURIComponent(version)}` : ''}?locale=${encodeURIComponent(locale)}`,
        document: ({ document, version, locale }: { document: string; version?: string | null; locale: string }) =>
            `/api/legal/documents/${encodeURIComponent(document)}${version ? `/${encodeURIComponent(version)}` : ''}?locale=${encodeURIComponent(locale)}`,
    },
} as const;
