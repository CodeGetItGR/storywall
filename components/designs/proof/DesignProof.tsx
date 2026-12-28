'use client';

import { GuestProof, type ProofProps } from '@/components/designs/proof/GuestProof';
import { HostProof } from '@/components/designs/proof/HostProof';

// The circus drawn by its design with a sample event, for guests or while the host types. For the proof's stories and tests:
// its page loads the host's part only for a host.
export function DesignProof({ editing = false, opening, ...shown }: ProofProps & { editing?: boolean }) {
    return editing ? <HostProof {...shown} /> : <GuestProof {...shown} opening={opening} />;
}
