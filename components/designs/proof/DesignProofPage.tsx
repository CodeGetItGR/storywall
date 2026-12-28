'use client';

import { useEffect, useState } from 'react';

import { DesignProof } from '@/components/designs/proof/DesignProof';
import { loadProofDesign, type ProofDesign } from '@/components/designs/proof/loadProofDesign';

// The proof on a page of its own, in the design's sky until its files are here.
export function DesignProofPage({ editing, lang }: { editing: boolean; lang: 'el' | 'en' }) {
    const [design, setDesign] = useState<ProofDesign | null>(null);
    useEffect(() => {
        loadProofDesign().then(setDesign, console.error);
    }, []);
    return (
        <main style={{ minHeight: '100svh', background: '#bfe4f1' }}>
            {design?.pack && <DesignProof design={design} lang={lang} editing={editing} opening={!editing} />}
            {/* What is wrong with the file, for whoever changes it */}
            {design && !design.pack && <pre>{JSON.stringify(design.problems, null, 2)}</pre>}
        </main>
    );
}
