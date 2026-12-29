// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { MANIFEST_FILE, PICTURES_DIR } from './screens';

const { devDependencies, scripts } = JSON.parse(readFileSync('package.json', 'utf8')) as Record<
    'devDependencies' | 'scripts',
    Record<string, string>
>;
const workflow = readFileSync('.github/workflows/site-screens.yml', 'utf8').replace(/\r\n/g, '\n');
const [setup, capture, openPr] = workflow.split(/\n {4}(?:capture|open-pr):\n/);

describe('site-screens workflow', () => {
    it('runs only after merges to staging, and not for its own pictures', () => {
        expect(setup).toContain('branches: [staging]');
        expect(setup).not.toContain('pull_request');
        expect(setup).toContain(`- '${PICTURES_DIR}/**'`);
        expect(setup).toContain(`- '${MANIFEST_FILE}'`);
    });

    it('captures in the container matching playwright-core', () => {
        expect(capture).toContain(`container: mcr.microsoft.com/playwright:v${devDependencies['playwright-core']}-noble`);
        expect(scripts['site-screens']).toBe('jiti scripts/site-screens/capture.ts');
        expect(capture).toContain('npm run site-screens');
    });

    it('installs and builds without the right to write', () => {
        expect(setup).toContain('permissions:\n    contents: read');
        expect(capture).not.toContain(': write');
        expect(openPr).not.toContain('npm ');
    });

    it('opens its pull request into staging', () => {
        expect(openPr).toContain('gh pr create --base staging');
        expect(openPr).toContain(`git add -A -- ${PICTURES_DIR} ${MANIFEST_FILE}`);
    });
});
