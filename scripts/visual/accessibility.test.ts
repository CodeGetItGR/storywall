// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { scanTargets, type StoryScan, summarize } from './accessibility';
import type { StoryIndex } from './stories';

const index = (stories: Record<string, string[]>): StoryIndex => ({
    v: 5,
    entries: Object.fromEntries(Object.entries(stories).map(([id, tags]) => [id, { id, title: 'UI/Button', name: id, type: 'story', tags }])),
});

const alt = { rule: 'image-alt', impact: 'critical', help: 'Images must have alternative text', helpUrl: 'https://example.com/image-alt' };
const contrast = { rule: 'color-contrast', impact: 'serious', help: 'Text must have enough contrast', helpUrl: 'https://example.com/contrast' };

describe('scanTargets', () => {
    it('scans each story once: in Greek, on a phone unless it only shows on a computer', () => {
        const targets = scanTargets(index({ a: [], b: ['visual-desktop-only'], c: ['visual-mobile-only'], d: ['visual-skip'] }));
        expect(targets.map(({ storyId, locale, width }) => `${storyId} ${locale} ${width}`)).toEqual(['a el mobile', 'b el desktop', 'c el mobile']);
    });
});

describe('summarize', () => {
    it('says when nothing was found', () => {
        expect(summarize([{ storyId: 'a', violations: [], error: null }])).toBe('## Accessibility\n\nNo problems in 1 story.\n');
    });

    it('has one row per rule, the most serious first, then the one in most stories', () => {
        const scans: StoryScan[] = [
            { storyId: 'a', violations: [{ ...contrast, elements: ['.x', '.y'] }], error: null },
            {
                storyId: 'b',
                violations: [
                    { ...contrast, elements: ['.x'] },
                    { ...alt, elements: ['img'] },
                ],
                error: null,
            },
            { storyId: 'c', violations: [], error: null },
        ];
        const rows = summarize(scans)
            .split('\n')
            .filter((line) => line.startsWith('| ['));
        expect(rows).toEqual([
            '| [image-alt](https://example.com/image-alt) | critical | Images must have alternative text | 1 | 1 | `b` |',
            '| [color-contrast](https://example.com/contrast) | serious | Text must have enough contrast | 2 | 3 | `a` |',
        ]);
        expect(summarize(scans)).toContain('Problems in 2 of 3 stories.');
    });

    it('lists the stories it could not scan', () => {
        const summary = summarize([
            { storyId: 'a', violations: [], error: null },
            { storyId: 'b', violations: [], error: 'Timed out' },
        ]);
        expect(summary).toContain('No problems in 1 story.');
        expect(summary).toContain('Not scanned: 1');
        expect(summary).toContain('- `b`: Timed out');
    });
});
