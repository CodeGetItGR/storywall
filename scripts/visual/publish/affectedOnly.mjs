// The affected-only trial's running count: how many PRs in a row had their prediction checked with no miss.
// Capturing only affected stories waits for TRIAL_GOAL of them. The count lives in the reports repo as
// affected-only.json, so every PR's publish job reads and updates the same one.

export const TRIAL_FILE = 'affected-only.json';
export const TRIAL_GOAL = 10;
const STORY_CAPTURE_ID = /^[^\s%#]+--[^\s%#]+--(en|el)--(mobile|desktop)$/;
const MAX_LISTED = 500;
const MAX_REASON = 200;

const emptyTrial = () => ({ counted: [], lastMiss: null });

// The trial result comes from the job that ran the PR's dependencies, so nothing in it is trusted.
// Reports from before the trial have none, and that's fine.
export function validateAffected(affected) {
    if (affected === undefined) return undefined;
    if (affected === null || typeof affected !== 'object' || Array.isArray(affected)) throw new Error('Manifest has an invalid affected-only result');
    if (affected.everything !== null && (typeof affected.everything !== 'string' || affected.everything.length > MAX_REASON))
        throw new Error('Manifest has an invalid affected-only reason');
    for (const field of ['predicted', 'total']) {
        if (!Number.isInteger(affected[field]) || affected[field] < 0) throw new Error(`Manifest has an invalid affected-only ${field}`);
    }
    for (const field of ['misses', 'traceDrift']) {
        const ids = affected[field];
        if (!Array.isArray(ids) || ids.length > MAX_LISTED || ids.some((id) => typeof id !== 'string' || !STORY_CAPTURE_ID.test(id)))
            throw new Error(`Manifest has an invalid affected-only ${field} list`);
    }
    return affected;
}

// Reads the stored count. A missing or broken file starts the count again rather than stopping the publish.
export function parseTrial(text) {
    try {
        const trial = JSON.parse(text);
        if (!Array.isArray(trial?.counted) || trial.counted.some((pr) => !Number.isInteger(pr))) return emptyTrial();
        return { counted: trial.counted, lastMiss: trial.lastMiss ?? null };
    } catch {
        return emptyTrial();
    }
}

// A miss starts the count again. A run that predicted everything tested nothing, so it doesn't count.
// A PR counts once, however many times its check runs, but a miss on any of its runs still resets the count.
export function updateTrial(trial, { pr, sha, affected }) {
    if (!affected) return trial;
    if (affected.misses.length > 0) return { counted: [], lastMiss: { pr, sha, misses: affected.misses } };
    if (affected.everything !== null || trial.counted.includes(pr)) return trial;
    return { ...trial, counted: [...trial.counted, pr] };
}

export const trialCount = (trial) => Math.min(trial.counted.length, TRIAL_GOAL);
