import { ApiError } from '@/lib/api/client';
import { invitationTrials } from '@/lib/invitationTrial/api';
import { forgetTrialKey, trialForTheme } from '@/lib/invitationTrial/keys';
import type { InvitationTrialDto } from '@/lib/invitationTrial/types';

export type TrialVisit = {
    // From /try/{id}; null on /try?design={slug}.
    id: string | null;
    design: string | null;
};

export type TrialOpening =
    | { kind: 'stored'; dto: InvitationTrialDto }
    // Nothing of that design yet: the first save creates it.
    | { kind: 'new'; design: string }
    | { kind: 'published'; eventId: string }
    // Expired, another browser's or account's, or never there: they look the same.
    | { kind: 'gone' }
    | { kind: 'missing' };

const NOT_OPENED = [400, 403, 404];

async function load(id: string): Promise<InvitationTrialDto | null> {
    try {
        return await invitationTrials.load(id);
    } catch (error) {
        if (error instanceof ApiError && NOT_OPENED.includes(error.status)) return null;
        throw error;
    }
}

async function openById(id: string): Promise<TrialOpening> {
    const dto = await load(id);
    if (!dto) return { kind: 'gone' };
    return dto.eventId ? { kind: 'published', eventId: dto.eventId } : { kind: 'stored', dto };
}

// The same design again goes on with the unfinished one: the account's first, then this browser's.
async function openDesign(design: string, signedIn: boolean): Promise<TrialOpening> {
    const owned = signedIn ? (await invitationTrials.list()).find(({ themeSlug }) => themeSlug === design)?.id : null;
    for (const id of [owned, trialForTheme(design)]) {
        if (!id) continue;
        const dto = await load(id);
        if (dto && !dto.eventId) return { kind: 'stored', dto };
        forgetTrialKey(id);
    }
    return { kind: 'new', design };
}

// What an address of /try opens. Throws when the server doesn't answer: nothing is started then.
export async function openTrial({ id, design, signedIn }: TrialVisit & { signedIn: boolean }): Promise<TrialOpening> {
    if (id) return openById(id);
    return design ? openDesign(design, signedIn) : { kind: 'missing' };
}
