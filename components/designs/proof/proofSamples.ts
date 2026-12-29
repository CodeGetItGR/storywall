import { proofDocument } from '@/components/designs/proof/proofDocument';
import { PROOF_EVENT, type ProofEvent } from '@/components/designs/proof/proofEvent';
import { PROOF_WEDDING, weddingDocument } from '@/components/designs/proof/proofWedding';
import type { InvitationDocument } from '@/lib/invitation/document';

// The sample event a design is shown with: a wedding for one made for weddings, a baptism for any other.
export const proofSampleOf = (eventType: string): { event: ProofEvent; start: InvitationDocument } =>
    eventType === 'WEDDING' ? { event: PROOF_WEDDING, start: weddingDocument() } : { event: PROOF_EVENT, start: proofDocument() };
