import { vi } from 'vitest';

const nextTimer = () => new Promise((resolve) => setTimeout(resolve, 0));

// jsdom lands a traversal some timers after it is asked for, and landing may start another (a skipped
// entry). Counts the ones still under way, so a test waits for the last to land however slow the machine
// is. Every traversal must have an entry to land on: one past either end of the history never lands.
export function trackHistoryTraversals() {
    let underWay = 0;
    // A hash navigation fires popstate too, without a traversal.
    const onPop = () => (underWay = Math.max(0, underWay - 1));
    window.addEventListener('popstate', onPop);
    const spies = (['back', 'forward', 'go'] as const).map((method) => {
        const original = window.history[method].bind(window.history) as (delta?: number) => void;
        return vi.spyOn(window.history, method).mockImplementation((delta?: number) => {
            underWay += 1;
            original(delta);
        });
    });

    return {
        settled: async () => {
            while (underWay > 0) await nextTimer();
            // Timers the landing itself started.
            await nextTimer();
        },
        stop: () => {
            window.removeEventListener('popstate', onPop);
            spies.forEach((spy) => spy.mockRestore());
        },
    };
}
