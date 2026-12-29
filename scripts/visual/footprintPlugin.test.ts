import { describe, expect, it } from 'vitest';

import { comparableCode, normalizeId, withoutRoot } from './footprintPlugin';

describe('footprint module code', () => {
    it('leaves the project path out, in both slash styles', () => {
        expect(withoutRoot('import "C:\\w\\app/x.js"; import "C:/w/app/y.js"', 'C:\\w\\app')).toBe('import "<root>/x.js"; import "<root>/y.js"');
    });

    it("leaves out the path hashes in Storybook's import names, only in its virtual modules", () => {
        const head = 'import * as entry_preview_336182573 from "/a/node_modules/x.js"; composeConfigs([entry_preview_336182573])';
        const base = 'import * as entry_preview_1138199853 from "/b/node_modules/x.js"; composeConfigs([entry_preview_1138199853])';
        const name = 'virtual:/@storybook/builder-vite/project-annotations.js';
        expect(comparableCode(name, head, '/a')).toBe(comparableCode(name, base, '/b'));
        expect(comparableCode('components/Card.tsx', 'const size_1234567 = 1', '/a')).toBe('const size_1234567 = 1');
    });

    it('names modules from the project root, and packages from node_modules', () => {
        expect(normalizeId('/w/app/components/Card.tsx', '/w/app')).toBe('components/Card.tsx');
        expect(normalizeId('/w/app/node_modules/react/index.js', '/w/app')).toBe('node_modules/react/index.js');
        expect(normalizeId('\0virtual:thing', '/w/app')).toBe('virtual:thing');
    });
});
