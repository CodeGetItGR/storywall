'use client';

import { createContext, useContext } from 'react';

import type { EventBillingResponseDto, EventDetailResponseDto, EventTypeConvention, PlanTierResponseDto } from '@/lib/api/types';
import type { PricedExtraId } from '@/lib/invitationExtras';
import type { TrialDetails, TrialExtra } from '@/lib/invitationTrial/types';

// The event an invitation became, as the server has it.
export type PublishedTrial = { event: EventDetailResponseDto; billing: EventBillingResponseDto };

// The invitation the create wizard publishes, designed before there was an event.
export type CreateEventTrial = {
    id: string;
    eventType: EventTypeConvention;
    // The tools its design uses (usedModules).
    used: string[];
    // The extras that cost more it has (pickedExtras).
    extras: PricedExtraId[];
    // Keeps on the design what is ticked in the wizard, but for the guest book, which is a section of it.
    setExtras: (extras: TrialExtra[]) => void;
    // Puts the guest book on the invitation, or takes it out. The next save sends it.
    showGuestBook: (shown: boolean) => void;
    details: TrialDetails;
    // On the signed-in account. Review and Pay wait for it.
    owned: boolean;
    // Set once Pay has made the event: its plan can't change any more, its duration can.
    published: PublishedTrial | null;
    onPublished: (published: PublishedTrial) => void;
    // The three answer false when it isn't done; error says why.
    flush: () => Promise<boolean>;
    saveDetails: (details: TrialDetails) => Promise<boolean>;
    claim: () => Promise<boolean>;
    // 'newer': it was changed somewhere else since.
    error: () => unknown | 'newer';
    revision: () => number;
    // The event it became in another tab, or by a Pay whose answer was lost.
    findEvent: () => Promise<string | null>;
    // Opens it again as the server has it.
    reload: () => Promise<void>;
    // Here because a public page, which opens the ordinary wizard too, doesn't have them.
    texts: {
        publishFailed: string;
        planChosen: string;
        newer: string;
        reception: string;
        noPlans: string;
        // The design couldn't be moved to the account.
        failed: string;
        retry: string;
    };
};

// null: an ordinary run of the wizard.
// What the plan step and the review show of the design being published.
export type CreateEventTrialView = {
    // The event exists, on this plan.
    isLocked: boolean;
    // Every plan of its event type on sale, also those it can't be published on.
    plansOnSale: readonly PlanTierResponseDto[];
    // What all four leaves off the single prices.
    saving: { amountMinor: number; currency: string } | null;
    isSavingDetails: boolean;
};

export const CreateEventTrialContext = createContext<CreateEventTrial | null>(null);

export function useCreateEventTrialContext(): CreateEventTrial | null {
    return useContext(CreateEventTrialContext);
}
