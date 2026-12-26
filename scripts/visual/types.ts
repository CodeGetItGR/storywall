import type { CaptureLocale, WidthName } from './config';

export type CaptureTarget = { id: string; storyId: string; title: string; name: string; locale: CaptureLocale; width: WidthName };

// `machine` is the CPU that took the capture, for the run log. Records saved before it existed have none.
// `ms` is how long the capture took, for planning the next run's shares. Records saved before it existed have none.
// What a capture depended on: class names in its final page, message keys it read, files it fetched (footprint.ts).
export type CaptureTrace = { classes: string[]; messages: string[]; urls: string[] };

// `trace` is what the capture depended on. Records saved before it existed have none, nor do failed captures.
export type CaptureRecord = CaptureTarget & {
    status: 'ok' | 'failed';
    hash: string | null;
    error: string | null;
    machine?: string;
    ms?: number;
    trace?: CaptureTrace;
};

export type CaptureState = 'changed' | 'new' | 'removed' | 'failed';

export type ReportEntry = CaptureTarget & {
    state: CaptureState;
    beforeHash: string | null;
    afterHash: string | null;
    percent: number;
    error: string | null;
    changeKey: string | null;
    images: { before?: string; after?: string; diff?: string; preview?: string };
};

export type Manifest = {
    headSha: string;
    baseSha: string;
    totalCaptures: number;
    counts: Record<CaptureState, number>;
    fingerprint: string;
    entries: ReportEntry[];
    groups: ChangeGroup[];
    missingStories: string[];
    // The affected-only trial: what capturing only the captures a footprint predicts as affected would have missed.
    // Reports from before the trial have none.
    affected?: AffectedSummary;
};

// `everything` says why every capture counted as affected, or is null when the prediction went capture by capture.
// `misses` came out changed or new while predicted unaffected. `traceDrift` were predicted unaffected but depended
// on something else in this build than in the base. `reasons` counts the predicted captures by why.
export type AffectedSummary = {
    everything: string | null;
    predicted: number;
    total: number;
    misses: string[];
    traceDrift: string[];
    reasons: Partial<Record<'code' | 'copy' | 'css' | 'files' | 'new', number>>;
};

export type ChangeGroup = { key: string; kind: 'color' | 'exact'; from?: string; to?: string };
