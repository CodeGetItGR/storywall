'use client';

import { Component, type ReactNode, useEffect, useEffectEvent } from 'react';

import { useReportCrash } from '@/hooks/useReportCrash';

type OpeningBoundaryProps = { onFail: () => void; children: ReactNode };

// An opening that throws, as it draws or as it moves, is taken away: the guest goes straight to the invitation instead
// of losing the whole page.
export class OpeningBoundary extends Component<OpeningBoundaryProps, { failed: { error: unknown } | null }> {
    state: { failed: { error: unknown } | null } = { failed: null };

    static getDerivedStateFromError(error: unknown) {
        return { failed: { error } };
    }

    render() {
        const { failed } = this.state;
        return failed ? <OpeningFailed error={failed.error} onFail={this.props.onFail} /> : this.props.children;
    }
}

function OpeningFailed({ error, onFail }: { error: unknown; onFail: () => void }) {
    useReportCrash(error);
    const fail = useEffectEvent(onFail);
    useEffect(() => fail(), []);
    return null;
}
