// Scans every story for accessibility problems with Storybook's own axe addon, so the result is the one its
// Accessibility panel shows, with the rules a story turns off left out. It runs apart from the captures, which never wait for it.

import type { Browser } from 'playwright-core';

import { allFailedSoFar, storyContext, storyUrl, waitOrExplain } from './capture';
import { CONCURRENCY, RENDER_TIMEOUT_MS, WIDTHS } from './config';
import { runPool } from './pool';
import { buildCaptureList, type StoryIndex } from './stories';
import type { CaptureTarget } from './types';

export type Violation = { rule: string; impact: string; help: string; helpUrl: string; elements: string[] };
export type StoryScan = { storyId: string; violations: Violation[]; error: string | null };

type AxeResult = {
    error?: unknown;
    violations?: { id: string; impact?: string | null; help: string; helpUrl: string; nodes: { target: unknown[] }[] }[];
};
type Finished = { status: string; reporters?: { type: string; result?: AxeResult }[] };
type Found = { violations: Violation[]; error: string | null };
// Not added to Window: capture.ts already declares the channel there, with the events it listens to.
type ScanWindow = {
    __scan?: Found;
    __STORYBOOK_ADDONS_CHANNEL__?: { on: (event: string, listener: (payload: Finished) => void) => void };
};

const IMPACTS = ['critical', 'serious', 'moderate', 'minor'];

// Language and width rarely change what axe finds, so each story is scanned once: in Greek, on a phone when it shows there.
export function scanTargets(index: StoryIndex): CaptureTarget[] {
    const byStory = new Map<string, CaptureTarget>();
    for (const target of buildCaptureList(index)) {
        if (target.locale !== 'el') continue;
        if (target.width === 'mobile' || !byStory.has(target.storyId)) byStory.set(target.storyId, target);
    }
    return [...byStory.values()];
}

// Runs before Storybook starts. The addon's result comes with the event that ends a story.
function watchScan() {
    const scanWindow = window as unknown as ScanWindow;
    const attach = () => {
        const channel = scanWindow.__STORYBOOK_ADDONS_CHANNEL__;
        if (!channel) {
            setTimeout(attach, 5);
            return;
        }
        channel.on('storyFinished', ({ reporters = [] }) => {
            const result = reporters.find((report) => report.type === 'a11y')?.result;
            const violations = (result?.violations ?? []).map(({ id, impact, help, helpUrl, nodes }) => ({
                rule: id,
                impact: impact ?? 'minor',
                help,
                helpUrl,
                elements: nodes.map((node) => node.target.join(' ')),
            }));
            const error = result?.violations
                ? null
                : result
                  ? `The scan failed: ${String(result.error)}`
                  : 'The story failed, or has the scan turned off';
            scanWindow.__scan = { violations, error };
        });
    };
    attach();
}

async function scanStory(browser: Browser, origin: string, target: CaptureTarget): Promise<StoryScan> {
    const { storyId, locale } = target;
    const size = WIDTHS.find((width) => width.name === target.width) ?? WIDTHS[0];
    const context = await storyContext(browser, { locale, viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1 });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(RENDER_TIMEOUT_MS);
        await page.addInitScript(watchScan);
        await page.goto(storyUrl(origin, target, true));
        await waitOrExplain(
            page.waitForFunction(() => (window as unknown as ScanWindow).__scan !== undefined),
            'the scan',
        );
        const found = await page.evaluate(() => (window as unknown as ScanWindow).__scan as Found);
        return { storyId, ...found };
    } catch (error) {
        return { storyId, violations: [], error: error instanceof Error ? error.message : String(error) };
    } finally {
        await context.close();
    }
}

export async function scanStories(browser: Browser, origin: string, targets: CaptureTarget[]): Promise<StoryScan[]> {
    let done = 0;
    let failed = 0;
    return runPool(targets, CONCURRENCY, async (target) => {
        const scan = await scanStory(browser, origin, target);
        done += 1;
        if (scan.error) failed += 1;
        if (allFailedSoFar(done, failed)) throw new Error(`The first ${done} scans all failed, so the run stopped. Last error: ${scan.error}`);
        if (done % 100 === 0 || done === targets.length) process.stdout.write(`Scanned ${done}/${targets.length}\n`);
        return scan;
    });
}

const stories = (count: number) => `${count} ${count === 1 ? 'story' : 'stories'}`;

// The run's summary: one row per rule, the most serious first, then the one in most stories.
export function summarize(scans: StoryScan[]): string {
    const scanned = scans.filter((scan) => scan.error === null);
    const unscanned = scans.filter((scan) => scan.error !== null);
    const rules = new Map<string, Violation & { storyIds: string[]; count: number }>();
    for (const { storyId, violations } of scanned) {
        for (const violation of violations) {
            const rule = rules.get(violation.rule) ?? { ...violation, storyIds: [], count: 0 };
            rule.storyIds.push(storyId);
            rule.count += violation.elements.length;
            rules.set(violation.rule, rule);
        }
    }
    const order = [...rules.values()].sort(
        (a, b) => IMPACTS.indexOf(a.impact) - IMPACTS.indexOf(b.impact) || b.storyIds.length - a.storyIds.length || a.rule.localeCompare(b.rule),
    );
    const withProblems = scanned.filter((scan) => scan.violations.length > 0).length;
    const lines = ['## Accessibility', ''];
    lines.push(withProblems === 0 ? `No problems in ${stories(scanned.length)}.` : `Problems in ${withProblems} of ${stories(scanned.length)}.`, '');
    if (order.length > 0) {
        lines.push('| Rule | Impact | What it means | Stories | Elements | Example |', '| --- | --- | --- | --- | --- | --- |');
        for (const { rule, helpUrl, impact, help, storyIds, count } of order) {
            lines.push(`| [${rule}](${helpUrl}) | ${impact} | ${help} | ${storyIds.length} | ${count} | \`${storyIds[0]}\` |`);
        }
        lines.push('');
    }
    if (unscanned.length > 0)
        lines.push(`Not scanned: ${unscanned.length}`, '', ...unscanned.map(({ storyId, error }) => `- \`${storyId}\`: ${error}`), '');
    return lines.join('\n');
}
