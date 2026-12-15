import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

// KAN-320: the room the app shell keeps under its content for the phone bar.
describe('phone bar room', () => {
    const css = readFileSync(join(process.cwd(), 'app/globals.css'), 'utf8');
    const room = css.match(/--tab-bar-h:\s*([^;]+);/)?.[1];

    it("grows by the phone's home indicator, as the bar does", () => {
        expect(room).toBe('calc(5rem + env(safe-area-inset-bottom, 0px))');
    });
});
