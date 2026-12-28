import kept from '@/components/designs/proof/keptDesign.json';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { proofUrls } from '@/components/designs/proof/proofUrls';
import type { DesignPack } from '@/lib/designs/format';

// The circus as it was compiled before the build (keptDesign.test.ts writes it), as a real invitation will get its design.
// Compiled on the page it needs every picture first, and a guest on a slow phone looked at an empty sky for 17 seconds.
export const keptDesign: ProofDesign = {
    pack: kept.pack as unknown as DesignPack,
    files: kept.files,
    problems: [],
    details: null,
    urls: proofUrls(kept.files),
};
