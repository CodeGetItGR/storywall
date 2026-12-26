import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';

import { type Browser, type BrowserContext, chromium, errors, type Page } from 'playwright-core';

import {
    BROWSER_LOCALES,
    CHROMIUM_ARGS,
    CONCURRENCY,
    CONTEXT_REUSE_LIMIT,
    EARLY_STOP_AFTER,
    HOST_RESOLVER_RULES,
    RENDER_TIMEOUT_MS,
    STABLE_FRAME_ATTEMPTS,
    STABLE_FRAME_DELAY_MS,
    WARM_CONTEXTS,
    WIDTHS,
} from './config';
import { decodePng, hashRaw } from './images';
import { runPool } from './pool';
import type { CaptureRecord, CaptureTarget } from './types';

// The CPU this runs on. Two runners can smooth edges differently, so the log names the machine behind each capture.
const cpuModel = cpus()[0]?.model.trim();
export const MACHINE = cpuModel ? cpuModel : 'unknown';

type StoryStatus = { state: 'pending' | 'rendered' | 'failed'; error: string | null };
type StoryChannel = {
    on: (
        event: string,
        listener: (
            payload?: { message?: string; title?: string; description?: string } | { message?: string; title?: string; description?: string }[],
        ) => void,
    ) => void;
};

declare global {
    interface Window {
        __visualStatus: StoryStatus;
        __STORYBOOK_ADDONS_CHANNEL__?: StoryChannel;
    }
}

// Runs before Storybook starts. It records the story's outcome from Storybook's own events.
function watchStory() {
    const status: StoryStatus = { state: 'pending', error: null };
    window.__visualStatus = status;
    const fail = (message: string) => {
        status.state = 'failed';
        status.error = status.error ?? message;
    };
    const attach = () => {
        const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
        if (!channel) {
            setTimeout(attach, 5);
            return;
        }
        channel.on('storyRendered', () => {
            if (status.state === 'pending') status.state = 'rendered';
        });
        channel.on('storyMissing', () => fail('Story not found, or its file failed to load'));
        for (const event of ['storyThrewException', 'storyErrored', 'playFunctionThrewException', 'unhandledErrorsWhilePlaying']) {
            channel.on(event, (payload) => {
                const first = Array.isArray(payload) ? payload[0] : payload;
                fail(`${event}: ${first?.message ?? first?.description ?? first?.title ?? ''}`);
            });
        }
    };
    attach();
}

// Without a running frame loop, a full-page screenshot can now and then draw the page with some responsive rules
// off, even though the page itself is right. In 400 tries of FeedPageSkeleton under load, about 1 shot in 25 came
// out wrong without this and none with it.
function keepFramesRunning() {
    const frame = () => requestAnimationFrame(frame);
    requestAnimationFrame(frame);
}

// Runs before the page's own scripts, so a story never starts with what the worker's previous story stored.
// Only in the top page: a same-origin frame inside a story must not wipe what the story itself just stored.
function clearStorage() {
    if (window !== window.top) return;
    try {
        localStorage.clear();
        sessionStorage.clear();
    } catch {
        // No storage: nothing to clear.
    }
}

export const launchBrowser = () => chromium.launch({ args: [`--host-resolver-rules=${HOST_RESOLVER_RULES}`, ...CHROMIUM_ARGS] });

const takeFrame = (page: Page) => page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide', scale: 'css' });

// Two identical frames in a row. Never waits for network idle: some stories mock a request that never answers.
async function stableFrame(page: Page, settleMs: number): Promise<Buffer | null> {
    let previous = await takeFrame(page);
    for (let attempt = 0; attempt < STABLE_FRAME_ATTEMPTS; attempt += 1) {
        await page.waitForTimeout(settleMs);
        const current = await takeFrame(page);
        if (current.equals(previous)) return current;
        previous = current;
    }
    return null;
}

type Shot = { png: Buffer } | { error: string; retry: boolean };

async function waitOrExplain(wait: Promise<unknown>, what: string) {
    try {
        await wait;
    } catch (error) {
        throw error instanceof errors.TimeoutError ? new Error(`Timed out waiting for ${what}`) : error;
    }
}

// Storybook only reports uncaught errors while a play function runs, so the page's own errors count too.
async function storyError(page: Page, pageErrors: string[]): Promise<string | null> {
    if (pageErrors.length > 0) return `Uncaught error: ${pageErrors[0]}`;
    const { status, errorPage } = await page.evaluate(() => ({
        status: window.__visualStatus,
        errorPage: document.body.classList.contains('sb-show-errordisplay'),
    }));
    if (status.state === 'failed') return status.error ?? 'Story failed';
    return errorPage ? 'Storybook is showing its error page' : null;
}

// How a run takes its shots. CI uses CAPTURE_SETTINGS; they are a parameter so other values can be measured.
export type CaptureSettings = { workers: number; warmContexts: boolean; settleMs: number };
export const CAPTURE_SETTINGS: CaptureSettings = { workers: CONCURRENCY, warmContexts: WARM_CONTEXTS, settleMs: STABLE_FRAME_DELAY_MS };

// Gives a capture a new page. `done` closes it. `broken` means the capture failed for a reason that isn't the story's,
// so a kept context is dropped instead of handed to the next capture.
type OpenedPage = { page: Page; done: (broken: boolean) => Promise<void> };
export type PageSource = { open: (target: CaptureTarget) => Promise<OpenedPage>; close: () => Promise<void> };

function newCaptureContext(browser: Browser, target: CaptureTarget) {
    const size = WIDTHS.find((width) => width.name === target.width);
    if (!size) throw new Error(`Unknown width ${target.width}`);
    return browser.newContext({
        viewport: { width: size.width, height: size.height },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
        colorScheme: 'light',
        timezoneId: 'Europe/Athens',
        locale: BROWSER_LOCALES[target.locale],
    });
}

// A new context for every capture: nothing is shared, and every capture loads Storybook and its mock worker cold.
export function freshPages(browser: Browser): PageSource {
    return {
        async open(target) {
            const context = await newCaptureContext(browser, target);
            try {
                return { page: await context.newPage(), done: () => context.close() };
            } catch (error) {
                await context.close();
                throw error;
            }
        },
        close: async () => undefined,
    };
}

// One worker's contexts, one per language and width, kept between its captures. Every capture still gets a new page,
// so nothing in a page's memory carries over, and cookies and storage are cleared before it loads. What carries over
// is the browser cache, compiled scripts and the registered mock worker, which only make loading faster.
// A context is replaced after CONTEXT_REUSE_LIMIT captures, so memory can't build up over a share.
export function warmPages(browser: Browser): PageSource {
    const kept = new Map<string, { context: BrowserContext; uses: number }>();
    async function drop(key: string) {
        const slot = kept.get(key);
        kept.delete(key);
        await slot?.context.close().catch(() => undefined);
    }
    async function contextFor(target: CaptureTarget) {
        const key = `${target.locale}/${target.width}`;
        if ((kept.get(key)?.uses ?? 0) >= CONTEXT_REUSE_LIMIT) await drop(key);
        let slot = kept.get(key);
        if (!slot) {
            const context = await newCaptureContext(browser, target);
            await context.addInitScript(clearStorage);
            slot = { context, uses: 0 };
            kept.set(key, slot);
        }
        slot.uses += 1;
        return { key, context: slot.context };
    }
    return {
        async open(target) {
            const { key, context } = await contextFor(target);
            try {
                await context.clearCookies();
                const page = await context.newPage();
                return {
                    page,
                    done: async (broken) => {
                        await page.close().catch(() => undefined);
                        if (broken) await drop(key);
                    },
                };
            } catch (error) {
                await drop(key);
                throw error;
            }
        },
        close: async () => {
            await Promise.all([...kept.keys()].map(drop));
        },
    };
}

async function shoot(pages: PageSource, origin: string, target: CaptureTarget, settleMs: number): Promise<Shot> {
    let opened: OpenedPage;
    try {
        opened = await pages.open(target);
    } catch (error) {
        return { error: error instanceof Error ? error.message : String(error), retry: true };
    }
    const { page } = opened;
    let broken = false;
    try {
        page.setDefaultTimeout(RENDER_TIMEOUT_MS);
        const pageErrors: string[] = [];
        page.on('pageerror', (error) => pageErrors.push(error.message));
        await page.addInitScript(watchStory);
        await page.addInitScript(keepFramesRunning);
        await page.goto(`${origin}/iframe.html?id=${encodeURIComponent(target.storyId)}&viewMode=story&globals=locale:${target.locale}`);
        await waitOrExplain(
            page.waitForFunction(() => window.__visualStatus.state !== 'pending'),
            'the story to render',
        );
        const thrown = await storyError(page, pageErrors);
        if (thrown) return { error: thrown, retry: false };
        // next/image lazy-loads by default, which would leave holes in a full-page capture.
        await page.evaluate(() => {
            document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((image) => {
                image.loading = 'eager';
            });
        });
        await waitOrExplain(
            page.waitForFunction(() => document.fonts.status === 'loaded' && [...document.images].every((image) => image.complete)),
            'fonts and images',
        );
        // A failed font or image also counts as finished, so check that they actually loaded.
        const broken = await page.evaluate(() => ({
            fonts: [...document.fonts].filter((font) => font.status === 'error').map((font) => font.family),
            images: [...document.images].filter((image) => image.naturalWidth === 0).map((image) => image.currentSrc || image.src),
        }));
        if (broken.fonts.length > 0) return { error: `Font failed to load: ${broken.fonts[0]}`, retry: true };
        if (broken.images.length > 0) return { error: `Image failed to load: ${broken.images[0]}`, retry: true };
        // Save my date tints a photo background once the browser has measured it.
        await waitOrExplain(
            page.waitForFunction(() => !document.querySelector('[data-photo-tone="pending"]')),
            'photo backgrounds to be measured',
        );
        const png = await stableFrame(page, settleMs);
        // A story can throw after it has rendered, and Storybook then replaces it with its error page.
        const late = await storyError(page, pageErrors);
        if (late) return { error: late, retry: false };
        return png ? { png } : { error: 'Never stopped changing', retry: true };
    } catch (error) {
        broken = true;
        return { error: error instanceof Error ? error.message : String(error), retry: true };
    } finally {
        await opened.done(broken);
    }
}

// A thrown error is the story's fault, so it isn't retried. Anything else can be a busy runner or a network blip.
// `ms` covers both attempts, because that is the time the capture costs a share.
// Retakes and base rechecks pass no `pages`, so each gets a fresh context: the story with nothing before it.
export async function captureTarget(
    browser: Browser,
    origin: string,
    target: CaptureTarget,
    outDir: string,
    pages: PageSource = freshPages(browser),
    settleMs: number = CAPTURE_SETTINGS.settleMs,
): Promise<CaptureRecord> {
    const started = performance.now();
    let result = await shoot(pages, origin, target, settleMs);
    if ('error' in result && result.retry) result = await shoot(pages, origin, target, settleMs);
    const ms = Math.round(performance.now() - started);
    if ('error' in result) return { ...target, status: 'failed', hash: null, error: result.error, machine: MACHINE, ms };
    writeFileSync(join(outDir, `${target.id}.png`), result.png);
    return { ...target, status: 'ok', hash: hashRaw(await decodePng(result.png)), error: null, machine: MACHINE, ms };
}

export const allFailedSoFar = (done: number, failed: number) => done === EARLY_STOP_AFTER && failed === done;

export async function captureAll(
    browser: Browser,
    origin: string,
    targets: CaptureTarget[],
    outDir: string,
    settings: CaptureSettings = CAPTURE_SETTINGS,
): Promise<CaptureRecord[]> {
    mkdirSync(outDir, { recursive: true });
    let done = 0;
    let failed = 0;
    let firstError = '';
    const sources = Array.from({ length: settings.workers }, () => (settings.warmContexts ? warmPages(browser) : freshPages(browser)));
    try {
        return await runPool(targets, settings.workers, async (target, worker) => {
            const record = await captureTarget(browser, origin, target, outDir, sources[worker], settings.settleMs);
            done += 1;
            if (record.status === 'failed') {
                failed += 1;
                firstError = firstError || (record.error ?? '');
            }
            // Every capture failing means the build is broken, not the stories. Stopping here avoids running out the job's time limit.
            if (allFailedSoFar(done, failed)) throw new Error(`The first ${done} captures all failed, so the run stopped. First error: ${firstError}`);
            if (done % 100 === 0 || done === targets.length) process.stdout.write(`Captured ${done}/${targets.length}\n`);
            return record;
        });
    } finally {
        await Promise.all(sources.map((source) => source.close()));
    }
}
