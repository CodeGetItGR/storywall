import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { DRAFT_TOKEN_HEADER } from '@/lib/invitation/draftTokens';
import { trialKey } from '@/lib/invitationTrial/keys';
import type { InvitationTrialDto, InvitationTrialSummaryDto, TrialDetails } from '@/lib/invitationTrial/types';

export type TrialContent = { themeSlug: string; document: unknown; details: TrialDetails };
export type TrialImagePurpose = 'PHOTO' | 'COVER';
// What a visitor ticked before their first photo: 18 or over, and these versions of the Terms and the Community Guidelines.
export type TrialUploadAcceptance = { termsVersion: string; guidelinesVersion: string };
export type TrialImageUpload = { file: Blob; purpose: TrialImagePurpose; acceptance?: TrialUploadAcceptance };
export type TrialImageDto = { mediaId: string; url: string; width: number | null; height: number | null };

// Without a key in this browser, only the account that owns the trial opens it.
export function trialKeyHeaders(id: string): Record<string, string> {
    const key = trialKey(id);
    return key ? { [DRAFT_TOKEN_HEADER]: key.token } : {};
}

const withKey = (id: string) => ({ headers: trialKeyHeaders(id) });

function imageForm({ file, purpose, acceptance }: TrialImageUpload): FormData {
    const form = new FormData();
    form.append('file', file);
    form.append('purpose', purpose);
    if (acceptance) {
        form.append('adultConfirmed', 'true');
        form.append('acceptedTermsVersion', acceptance.termsVersion);
        form.append('acceptedGuidelinesVersion', acceptance.guidelinesVersion);
    }
    return form;
}

const { root, byId, claim, images } = endpoints.invitationTrials;

export const invitationTrials = {
    // The answer's token is the caller's to keep (keys.saveTrialKey says whether the browser can).
    create: (content: TrialContent) => api.post<InvitationTrialDto>(root, content),
    load: (id: string) => api.get<InvitationTrialDto>(byId(id), withKey(id)),
    save: (id: string, input: TrialContent & { revision: number }) =>
        api.put<{ revision: number; expiresAt: string }>(byId(id), input, withKey(id)),
    remove: (id: string) => api.del<void>(byId(id), withKey(id)),
    claim: (id: string) => api.post<InvitationTrialDto>(claim(id), undefined, withKey(id)),
    list: () => api.get<InvitationTrialSummaryDto[]>(root),
    uploadImage: (id: string, upload: TrialImageUpload) => api.postForm<TrialImageDto>(images(id), imageForm(upload), withKey(id)),
};
