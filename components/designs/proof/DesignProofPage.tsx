'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

import { GuestProof } from '@/components/designs/proof/GuestProof';
import type { ProofDesign } from '@/components/designs/proof/loadProofDesign';
import { useIsHydrated } from '@/hooks/useIsHydrated';

// Its text editor is heavy, and a guest never needs it.
const HostProof = dynamic(() => import('@/components/designs/proof/HostProof').then((module) => module.HostProof));

type DesignProofPageProps = {
    editing: boolean;
    lang: 'el' | 'en';
    // None: the page loads the design's files and compiles them itself.
    kept: ProofDesign | null;
};

// The proof on a page of its own, in the design's sky until its scripts run: drawn before, the page would show for a moment
// and then the curtain over it.
export function DesignProofPage({ editing, lang, kept }: DesignProofPageProps) {
    const isHydrated = useIsHydrated();
    const [loaded, setLoaded] = useState<ProofDesign | null>(null);
    const design = kept ?? loaded;
    useEffect(() => {
        if (kept) return;
        void import('@/components/designs/proof/loadProofDesign').then((module) => module.loadProofDesign()).then(setLoaded, console.error);
    }, [kept]);
    const isReady = isHydrated && design?.pack;
    return (
        <main style={{ minHeight: '100svh', background: '#bfe4f1' }}>
            {isReady && (editing ? <HostProof design={design} lang={lang} /> : <GuestProof design={design} lang={lang} opening />)}
            {/* What is wrong with the file, for whoever changes it */}
            {design && !design.pack && <pre>{JSON.stringify(design.problems, null, 2)}</pre>}
        </main>
    );
}
