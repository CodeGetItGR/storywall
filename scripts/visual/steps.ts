// Steps shared by the local commands in run.ts and the CI steps in ci.ts.

import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { Browser } from 'playwright-core';

import { captureAll, captureTarget, launchBrowser, MACHINE } from './capture';
import { findMissingStories } from './missingStories';
import { type BaseRecheck, buildReport } from './report';
import { serveStatic } from './server';
import { buildCaptureList, type StoryIndex } from './stories';
import type { CaptureRecord } from './types';

export const OUT = 'visual-output';
export const BASE_DIR = join(OUT, 'base');
export const HEAD_DIR = join(OUT, 'head');
export const REPORT_DIR = join(OUT, 'report');
export const BASE_STORYBOOK_DIR = join(OUT, 'base-storybook');
// The base build kept inside the base folder, so the cache saves it with the captures for the base recheck.
// The capture jobs can't use it: a share clears its output folder, which is the base folder, before capturing.
export const SAVED_BASE_STORYBOOK_DIR = join(BASE_DIR, 'storybook');
// Where the recheck puts the base it takes again. Outside the base folder, so the saved base stays as captured.
export const BASE_RECHECK_DIR = join(OUT, 'base-recheck');
export const STORYBOOK_DIR = 'storybook-static';

export const print = (line: string) => process.stdout.write(`${line}\n`);

export const git = (...gitArgs: string[]) => execFileSync('git', gitArgs, { encoding: 'utf8' }).trim();

// The build asks Google for the address of each font's files. Now and then Google answers with another copy of a font,
// from this address, and its letters have slightly different edges. Every story in that font then looks changed.
const OTHER_FONT_COPY = 'fonts.gstatic.com/l/font';
const FONT_BUILDS = 3;

const hasOtherFontCopy = (outDir: string) =>
    readdirSync(outDir, { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.(js|css)$/.test(file))
        .some((file) => readFileSync(join(outDir, file), 'utf8').includes(OTHER_FONT_COPY));

// Builds again until every font comes from its usual address, so two builds can be compared.
export function buildWithUsualFonts(build: () => void, outDir: string) {
    for (let count = 1; count <= FONT_BUILDS; count += 1) {
        build();
        if (!hasOtherFontCopy(outDir)) return;
        print(`Google sent another copy of a font. ${count < FONT_BUILDS ? 'Building again' : 'Keeping this build: some letters can look changed'}.`);
    }
}

export function buildStorybook(cwd: string, outDir: string) {
    buildWithUsualFonts(
        () =>
            execSync(`npx storybook build --quiet -o "${outDir}"`, {
                cwd,
                stdio: 'inherit',
                env: { ...process.env, STORYBOOK_DISABLE_TELEMETRY: '1' },
            }),
        resolve(cwd, outDir),
    );
    writeBuildCommit(cwd, outDir);
}

// Notes which commit a build is from, so the base recheck never captures from another commit's build.
export function writeBuildCommit(cwd: string, outDir: string) {
    writeFileSync(resolve(cwd, outDir, 'commit.txt'), execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim());
}

export function targetsFrom(storybookDir: string) {
    return buildCaptureList(JSON.parse(readFileSync(join(storybookDir, 'index.json'), 'utf8')) as StoryIndex);
}

export function saveRecords(dir: string, records: CaptureRecord[], sha: string) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'captures.json'), JSON.stringify(records));
    writeFileSync(join(dir, 'sha.txt'), sha);
}

export const readRecords = (dir: string) => JSON.parse(readFileSync(join(dir, 'captures.json'), 'utf8')) as CaptureRecord[];

// Serves a built Storybook to a new browser for as long as `work` runs.
export async function withStorybook<Result>(storybookDir: string, work: (browser: Browser, origin: string) => Promise<Result>): Promise<Result> {
    const browser = await launchBrowser();
    print(`Capturing on ${MACHINE}`);
    try {
        const server = await serveStatic(storybookDir);
        try {
            return await work(browser, server.origin);
        } finally {
            await server.close();
        }
    } finally {
        await browser.close();
    }
}

// Serves the base build while `work` runs, so a capture can have its base taken again on this machine.
// Without the build or its story index there is nothing to capture from, and the report runs without a recheck,
// and the log says so (except with no build folder at all, as in local runs).
// A build from another commit could clear a real change, so it is never used.
export async function withBaseRecheck<Result>(
    browser: Browser,
    storybookDir: string | undefined,
    baseSha: string,
    outDir: string,
    work: (baseRecheck: BaseRecheck | undefined) => Promise<Result>,
): Promise<Result> {
    if (!storybookDir) return work(undefined);
    if (!existsSync(join(storybookDir, 'index.json'))) {
        print(`No base recheck: no base build in ${storybookDir}`);
        return work(undefined);
    }
    const commitFile = join(storybookDir, 'commit.txt');
    const commit = existsSync(commitFile) ? readFileSync(commitFile, 'utf8').trim() : 'unknown';
    if (commit !== baseSha) {
        print(`No base recheck: the base build is for ${commit}, not ${baseSha}`);
        return work(undefined);
    }
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });
    const server = await serveStatic(storybookDir);
    try {
        return await work({ dir: outDir, retake: (target) => captureTarget(browser, server.origin, target, outDir) });
    } finally {
        await server.close();
    }
}

export async function captureBuild(browser: Browser, storybookDir: string, outDir: string): Promise<CaptureRecord[]> {
    const server = await serveStatic(storybookDir);
    try {
        return await captureAll(browser, server.origin, targetsFrom(storybookDir), outDir);
    } finally {
        await server.close();
    }
}

// Builds a commit's Storybook in a temporary worktree. Returns false for a commit from before Storybook existed.
export function buildCommitStorybook(sha: string, outDir: string): boolean {
    const source = resolve(OUT, 'base-src');
    rmSync(source, { recursive: true, force: true });
    rmSync(outDir, { recursive: true, force: true });
    git('worktree', 'prune');
    git('worktree', 'add', '--detach', source, sha);
    try {
        if (!existsSync(join(source, '.storybook', 'main.ts'))) return false;
        execSync('npm ci', { cwd: source, stdio: 'inherit' });
        buildStorybook(source, resolve(outDir));
        return true;
    } finally {
        // A locked file on Windows must not hide the real error.
        try {
            git('worktree', 'remove', '--force', source);
        } catch (error) {
            console.warn(`Could not remove the temporary worktree ${source}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
}

// Reuses saved captures when they belong to this commit. Otherwise builds and captures that commit,
// keeping its build in the base folder for the base recheck. A commit from before Storybook existed
// has no captures, so all stories count as new.
export async function loadOrBuildBase(browser: Browser, baseSha: string): Promise<CaptureRecord[]> {
    const shaFile = join(BASE_DIR, 'sha.txt');
    if (existsSync(shaFile) && readFileSync(shaFile, 'utf8').trim() === baseSha) {
        print(`Using saved captures for ${baseSha}`);
        return readRecords(BASE_DIR);
    }
    print(`Building captures for ${baseSha}`);
    rmSync(BASE_DIR, { recursive: true, force: true });
    mkdirSync(BASE_DIR, { recursive: true });
    const records = buildCommitStorybook(baseSha, SAVED_BASE_STORYBOOK_DIR) ? await captureBuild(browser, SAVED_BASE_STORYBOOK_DIR, BASE_DIR) : [];
    saveRecords(BASE_DIR, records, baseSha);
    return records;
}

// Compares the head captures with the base and writes the report. `origin` serves the head build, for retakes.
// With `baseStorybookDir`, a capture that still differs after its retakes has its base taken again on this machine.
export async function writeReport(browser: Browser, origin: string, headRecords: CaptureRecord[], baseSha: string, baseStorybookDir?: string) {
    const headSha = git('rev-parse', 'HEAD');
    rmSync(REPORT_DIR, { recursive: true, force: true });
    const baseRecords = await loadOrBuildBase(browser, baseSha);
    const added = git('diff', '--diff-filter=A', '--name-only', baseSha, 'HEAD').split('\n').filter(Boolean);
    const manifest = await withBaseRecheck(browser, baseStorybookDir, baseSha, BASE_RECHECK_DIR, (baseRecheck) =>
        buildReport({
            baseDir: BASE_DIR,
            headDir: HEAD_DIR,
            reportDir: REPORT_DIR,
            baseRecords,
            headRecords,
            baseSha,
            headSha,
            missingStories: findMissingStories(added, existsSync),
            retake: (target) => captureTarget(browser, origin, target, HEAD_DIR),
            baseRecheck,
        }),
    );
    copyFileSync(join('scripts', 'visual', 'report', 'dist', 'index.html'), join(REPORT_DIR, 'index.html'));
    const { changed, removed, failed } = manifest.counts;
    print(`${changed} changed, ${manifest.counts.new} new, ${removed} removed, ${failed} failed, of ${manifest.totalCaptures} captures.`);
    for (const entry of manifest.entries.filter((item) => item.state === 'failed')) print(`FAILED ${entry.id}: ${entry.error}`);
}
