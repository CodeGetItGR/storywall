import { applyPatches, type Draft, enablePatches, type Patch, produceWithPatches } from 'immer';

enablePatches();

export const PRINT_HISTORY_LIMIT = 100;

type Step = { patches: Patch[]; inverse: Patch[] };
export type History<T extends object> = { present: T; past: Step[]; future: Step[]; gesture: Step | null };

export function createHistory<T extends object>(present: T): History<T> {
    return { present, past: [], future: [], gesture: null };
}

// Pushes a finished gesture as one step.
export function endGesture<T extends object>(h: History<T>): History<T> {
    if (!h.gesture) return h;
    return { ...h, past: [...h.past, h.gesture].slice(-PRINT_HISTORY_LIMIT), gesture: null };
}

// `gesture`: the edit belongs to a drag or pinch still going on; it joins the open gesture step.
export function edit<T extends object>(h: History<T>, recipe: (draft: Draft<T>) => void, options: { gesture?: boolean } = {}): History<T> {
    const [present, patches, inverse] = produceWithPatches(h.present, recipe);
    if (patches.length === 0) return h;
    if (options.gesture) {
        const gesture = h.gesture
            ? { patches: [...h.gesture.patches, ...patches], inverse: [...inverse, ...h.gesture.inverse] }
            : { patches, inverse };
        return { ...h, present, gesture, future: [] };
    }
    const closed = endGesture(h);
    return { present, past: [...closed.past, { patches, inverse }].slice(-PRINT_HISTORY_LIMIT), future: [], gesture: null };
}

export const canUndo = <T extends object>(h: History<T>) => h.past.length > 0 || h.gesture !== null;
export const canRedo = <T extends object>(h: History<T>) => h.future.length > 0;

const patched = <T extends object>(value: T, patches: Patch[]) => applyPatches(value as Record<string, unknown>, patches) as T;

export function undo<T extends object>(h: History<T>): History<T> {
    const closed = endGesture(h);
    const step = closed.past.at(-1);
    if (!step) return closed;
    return { present: patched(closed.present, step.inverse), past: closed.past.slice(0, -1), future: [step, ...closed.future], gesture: null };
}

export function redo<T extends object>(h: History<T>): History<T> {
    const [step, ...future] = h.future;
    if (!step) return h;
    return { present: patched(h.present, step.patches), past: [...h.past, step].slice(-PRINT_HISTORY_LIMIT), future, gesture: null };
}
