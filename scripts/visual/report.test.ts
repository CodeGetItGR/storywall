// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLEAR_CHANGE_PERCENT, MAX_RETAKEN_CAPTURES, RETAKES } from './config';
import { fingerprint } from './fingerprint';
import { decodePng, hashRaw } from './images';
import { type BaseRecheck, buildReport } from './report';
import type { CaptureRecord, CaptureTarget, Manifest } from './types';

const solid = (gray: number) =>
    sharp({ create: { width: 20, height: 20, channels: 4, background: { r: gray, g: gray, b: gray, alpha: 1 } } })
        .png()
        .toBuffer();

const target = (id: string): CaptureTarget => ({ id, storyId: id, title: 'UI/Button', name: id, locale: 'en', width: 'mobile' });

describe('buildReport', () => {
    let root: string;
    let baseDir: string;
    let headDir: string;
    let reportDir: string;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), 'visual-report-'));
        baseDir = join(root, 'base');
        headDir = join(root, 'head');
        reportDir = join(root, 'report');
        mkdirSync(baseDir);
        mkdirSync(headDir);
    });

    afterEach(() => rmSync(root, { recursive: true, force: true }));

    async function record(dir: string, id: string, gray: number): Promise<CaptureRecord> {
        const png = await solid(gray);
        writeFileSync(join(dir, `${id}.png`), png);
        return { ...target(id), status: 'ok', hash: hashRaw(await decodePng(png)), error: null };
    }

    const noRetake = () => Promise.reject(new Error('no retake expected'));

    const run = (
        baseRecords: CaptureRecord[],
        headRecords: CaptureRecord[],
        retake: (t: CaptureTarget) => Promise<CaptureRecord> = noRetake,
        baseRecheck?: BaseRecheck,
    ) =>
        buildReport({
            baseDir,
            headDir,
            reportDir,
            baseRecords,
            headRecords,
            baseSha: 'b',
            headSha: 'h',
            missingStories: ['components/x/Y.tsx'],
            retake,
            baseRecheck,
        });

    // The first pixel of a report image. webp is lossy, so callers allow a step or two.
    const firstGray = async (image: string | undefined) =>
        (
            await sharp(readFileSync(join(reportDir, image as string)))
                .raw()
                .toBuffer()
        )[0];

    it('leaves unchanged captures out of the report', async () => {
        const manifest = await run([await record(baseDir, 'a', 10)], [await record(headDir, 'a', 10)]);
        expect(manifest.entries).toEqual([]);
        expect(manifest.counts).toEqual({ changed: 0, new: 0, removed: 0, failed: 0 });
        expect(manifest.totalCaptures).toBe(1);
    });

    it('reports a changed capture with before, after, diff and preview images', async () => {
        const headRecord = await record(headDir, 'a', 200);
        const retake = vi.fn(async () => headRecord);
        const manifest = await run([await record(baseDir, 'a', 10)], [headRecord], retake);
        const [entry] = manifest.entries;
        expect(entry.state).toBe('changed');
        expect(entry.percent).toBe(100);
        // The retake repeats a clear change exactly, so a second one would show nothing new.
        expect(retake).toHaveBeenCalledTimes(1);
        for (const image of [entry.images.before, entry.images.after, entry.images.diff, entry.images.preview]) {
            expect(image).toMatch(/^img\/[0-9a-f]{16}-(before|after|diff|preview)\.webp$/);
            expect(existsSync(join(reportDir, image as string))).toBe(true);
        }
    });

    it('drops a difference that a retake clears', async () => {
        const baseRecord = await record(baseDir, 'a', 10);
        const flaky = await record(headDir, 'a', 200);
        const retake = vi.fn(async () => record(headDir, 'a', 10));
        const manifest = await run([baseRecord], [flaky], retake);
        expect(manifest.entries).toEqual([]);
        expect(retake).toHaveBeenCalledTimes(1);
    });

    // A strip of 12 of the 3600 pixels: over the pixel budget, but only 0.33% of the picture.
    async function recordWithStrip(dir: string, id: string, strip: number): Promise<CaptureRecord> {
        const layer = (width: number, height: number, gray: number) =>
            sharp({ create: { width, height, channels: 4, background: { r: gray, g: gray, b: gray, alpha: 1 } } });
        const input = await layer(12, 1, strip).png().toBuffer();
        const png = await layer(60, 60, 10)
            .composite([{ input, left: 0, top: 0 }])
            .png()
            .toBuffer();
        writeFileSync(join(dir, `${id}.png`), png);
        return { ...target(id), status: 'ok', hash: hashRaw(await decodePng(png)), error: null };
    }

    it('takes every retake of a small difference, even when one repeats it exactly', async () => {
        const baseRecord = await recordWithStrip(baseDir, 'a', 10);
        const headRecord = await recordWithStrip(headDir, 'a', 200);
        const retake = vi.fn(async () => headRecord);
        const manifest = await run([baseRecord], [headRecord], retake);
        expect(manifest.entries[0].percent).toBeLessThan(CLEAR_CHANGE_PERCENT);
        expect(retake).toHaveBeenCalledTimes(RETAKES);
    });

    it('takes every retake while they keep giving different pictures', async () => {
        const baseRecord = await record(baseDir, 'a', 10);
        const headRecord = await record(headDir, 'a', 200);
        const grays = [150, 100];
        const retake = vi.fn(async () => record(headDir, 'a', grays.shift() as number));
        const manifest = await run([baseRecord], [headRecord], retake);
        expect(manifest.counts.changed).toBe(1);
        expect(retake).toHaveBeenCalledTimes(RETAKES);
    });

    it('reports a retake that fails as failed, with its error', async () => {
        const baseRecord = await record(baseDir, 'a', 10);
        const differs = await record(headDir, 'a', 200);
        const retake = vi.fn(async (t: CaptureTarget): Promise<CaptureRecord> => ({ ...t, status: 'failed', hash: null, error: 'Boom on retake' }));
        const manifest = await run([baseRecord], [differs], retake);
        expect(manifest.entries).toHaveLength(1);
        expect(manifest.entries[0].state).toBe('failed');
        expect(manifest.entries[0].error).toBe('Boom on retake');
        expect(manifest.counts.failed).toBe(1);
        expect(manifest.counts.changed).toBe(0);
    });

    it('stops retaking after the limit and still reports every change', async () => {
        const ids = Array.from({ length: MAX_RETAKEN_CAPTURES + 2 }, (_, index) => `story-${index}`);
        const baseRecords = await Promise.all(ids.map((id) => record(baseDir, id, 10)));
        const headRecords = await Promise.all(ids.map((id) => record(headDir, id, 200)));
        const retake = vi.fn(async (t: CaptureTarget) => headRecords.find((item) => item.id === t.id) as CaptureRecord);
        const manifest = await run(baseRecords, headRecords, retake);
        expect(manifest.counts.changed).toBe(ids.length);
        expect(retake).toHaveBeenCalledTimes(MAX_RETAKEN_CAPTURES);
    });

    it('reports new, removed and failed captures', async () => {
        const failed: CaptureRecord = { ...target('c'), status: 'failed', hash: null, error: 'Boom' };
        const manifest = await run([await record(baseDir, 'b', 10), await record(baseDir, 'c', 10)], [await record(headDir, 'a', 10), failed]);
        const states = Object.fromEntries(manifest.entries.map((entry) => [entry.id, entry.state]));
        expect(states).toEqual({ a: 'new', b: 'removed', c: 'failed' });
        expect(manifest.counts).toEqual({ changed: 0, new: 1, removed: 1, failed: 1 });
        const failedEntry = manifest.entries.find((entry) => entry.id === 'c');
        expect(failedEntry?.error).toBe('Boom');
        expect(failedEntry?.images).toEqual({});
    });

    it('treats a story that failed on the base as new', async () => {
        const baseFailed: CaptureRecord = { ...target('a'), status: 'failed', hash: null, error: 'Boom' };
        const manifest = await run([baseFailed], [await record(headDir, 'a', 10)]);
        expect(manifest.entries[0].state).toBe('new');
    });

    it('writes manifest.json with the fingerprint and missing stories', async () => {
        const manifest = await run([], [await record(headDir, 'a', 10)]);
        const written = JSON.parse(readFileSync(join(reportDir, 'manifest.json'), 'utf8')) as Manifest;
        expect(written.fingerprint).toBe(manifest.fingerprint);
        expect(written.fingerprint).toMatch(/^[0-9a-f]{64}$/);
        expect(written.missingStories).toEqual(['components/x/Y.tsx']);
    });

    it('groups captures with the same change', async () => {
        // d gets darker, so its change matches no other capture.
        const heads = [
            await record(headDir, 'a', 200),
            await record(headDir, 'b', 200),
            await record(headDir, 'c', 10),
            await record(headDir, 'd', 10),
        ];
        const retake = vi.fn(async (t: CaptureTarget) => heads.find((item) => item.id === t.id) as CaptureRecord);
        const bases = [await record(baseDir, 'a', 10), await record(baseDir, 'b', 10), await record(baseDir, 'd', 200)];
        const manifest = await run(bases, heads, retake);
        expect(manifest.groups).toEqual([{ key: 'color-1', kind: 'color', from: '#0a0a0a', to: '#c8c8c8' }]);
        const keys = Object.fromEntries(manifest.entries.map((entry) => [entry.id, entry.changeKey]));
        expect(keys).toEqual({ a: 'color-1', b: 'color-1', c: null, d: null });
    });

    it('writes the groups to manifest.json', async () => {
        const heads = [await record(headDir, 'a', 200), await record(headDir, 'b', 200)];
        const retake = vi.fn(async (t: CaptureTarget) => heads.find((item) => item.id === t.id) as CaptureRecord);
        await run([await record(baseDir, 'a', 10), await record(baseDir, 'b', 10)], heads, retake);
        const written = JSON.parse(readFileSync(join(reportDir, 'manifest.json'), 'utf8')) as Manifest;
        expect(written.groups).toHaveLength(1);
        expect(written.entries[0].changeKey).toBe('color-1');
    });

    it('keeps the fingerprint independent of grouping', async () => {
        const heads = [await record(headDir, 'a', 200), await record(headDir, 'b', 200)];
        const retake = vi.fn(async (t: CaptureTarget) => heads.find((item) => item.id === t.id) as CaptureRecord);
        const manifest = await run([await record(baseDir, 'a', 10), await record(baseDir, 'b', 10)], heads, retake);
        expect(manifest.entries.map((entry) => entry.changeKey)).toEqual(['color-1', 'color-1']);
        const ungrouped = manifest.entries.map((entry) => ({ ...entry, changeKey: null }));
        expect(manifest.fingerprint).toBe(fingerprint(ungrouped));
    });

    describe('base recheck', () => {
        let recheckDir: string;

        beforeEach(() => {
            recheckDir = join(root, 'recheck');
            mkdirSync(recheckDir);
        });

        afterEach(() => vi.restoreAllMocks());

        // Every head retake gives the same shot, like a real change or a machine difference.
        const sameHead = (head: CaptureRecord) => vi.fn(async () => head);

        it('clears a capture whose base, taken again here, matches the head', async () => {
            const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
            const base = { ...(await record(baseDir, 'a', 10)), machine: 'CPU A' };
            const head = await record(headDir, 'a', 200);
            const retakeBase = vi.fn(async () => ({ ...(await record(recheckDir, 'a', 200)), machine: 'CPU B' }));
            const manifest = await run([base], [head], sameHead(head), { dir: recheckDir, retake: retakeBase });
            expect(manifest.entries).toEqual([]);
            expect(retakeBase).toHaveBeenCalledTimes(1);
            expect(retakeBase).toHaveBeenCalledWith(target('a'));
            expect(log).toHaveBeenCalledWith('Cleared by a base recheck: a (base: CPU A, here: CPU B)\n');
        });

        it('reports a capture that still differs against the base taken here, with the saved base hash', async () => {
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const fresh = await record(recheckDir, 'a', 100);
            const manifest = await run([base], [head], sameHead(head), { dir: recheckDir, retake: vi.fn(async () => fresh) });
            const [entry] = manifest.entries;
            expect(entry.state).toBe('changed');
            expect(entry.beforeHash).toBe(base.hash);
            expect(entry.afterHash).toBe(head.hash);
            expect(Math.abs((await firstGray(entry.images.before)) - 100)).toBeLessThanOrEqual(2);
        });

        it('keeps the change against the saved base when the base recheck fails', async () => {
            const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const failing = vi.fn(async (t: CaptureTarget): Promise<CaptureRecord> => ({
                ...t,
                status: 'failed',
                hash: null,
                error: 'Boom on base',
            }));
            const manifest = await run([base], [head], sameHead(head), { dir: recheckDir, retake: failing });
            const [entry] = manifest.entries;
            expect(entry.state).toBe('changed');
            expect(entry.beforeHash).toBe(base.hash);
            expect(Math.abs((await firstGray(entry.images.before)) - 10)).toBeLessThanOrEqual(2);
            expect(log).toHaveBeenCalledWith('Base recheck failed: a: Boom on base\n');
        });

        it('keeps the change against the saved base when the base recheck throws', async () => {
            const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const throwing = vi.fn(async (): Promise<CaptureRecord> => {
                throw new Error('Boom thrown');
            });
            const manifest = await run([base], [head], sameHead(head), { dir: recheckDir, retake: throwing });
            const [entry] = manifest.entries;
            expect(entry.state).toBe('changed');
            expect(entry.beforeHash).toBe(base.hash);
            expect(Math.abs((await firstGray(entry.images.before)) - 10)).toBeLessThanOrEqual(2);
            expect(log).toHaveBeenCalledWith('Base recheck failed: a: Boom thrown\n');
        });

        it('keeps the change against the saved base when the base recheck leaves no image', async () => {
            const log = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const noImage = vi.fn(async (t: CaptureTarget): Promise<CaptureRecord> => ({ ...t, status: 'ok', hash: 'x', error: null }));
            const manifest = await run([base], [head], sameHead(head), { dir: recheckDir, retake: noImage });
            const [entry] = manifest.entries;
            expect(entry.state).toBe('changed');
            expect(entry.beforeHash).toBe(base.hash);
            expect(log).toHaveBeenCalledWith(expect.stringMatching(/^Base recheck failed: a: /));
        });

        it('compares the fresh base with the latest head retake', async () => {
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const retakeHead = vi.fn(async () => record(headDir, 'a', 150));
            const manifest = await run([base], [head], retakeHead, { dir: recheckDir, retake: vi.fn(async () => record(recheckDir, 'a', 150)) });
            expect(manifest.entries).toEqual([]);
        });

        it('reports a change when the fresh base matches only the original head', async () => {
            const base = await record(baseDir, 'a', 10);
            const head = await record(headDir, 'a', 200);
            const retakeHead = vi.fn(async () => record(headDir, 'a', 150));
            const manifest = await run([base], [head], retakeHead, { dir: recheckDir, retake: vi.fn(async () => record(recheckDir, 'a', 200)) });
            expect(manifest.entries[0].state).toBe('changed');
        });

        it('does not recheck the base when a head retake clears the capture', async () => {
            const base = await record(baseDir, 'a', 10);
            const flaky = await record(headDir, 'a', 200);
            const retakeBase = vi.fn(async (t: CaptureTarget) => record(recheckDir, t.id, 10));
            const manifest = await run(
                [base],
                [flaky],
                vi.fn(async () => record(headDir, 'a', 10)),
                { dir: recheckDir, retake: retakeBase },
            );
            expect(manifest.entries).toEqual([]);
            expect(retakeBase).not.toHaveBeenCalled();
        });

        it('rechecks the base only within the retake limit', async () => {
            const ids = Array.from({ length: MAX_RETAKEN_CAPTURES + 2 }, (_, index) => `story-${index}`);
            const baseRecords = await Promise.all(ids.map((id) => record(baseDir, id, 10)));
            const headRecords = await Promise.all(ids.map((id) => record(headDir, id, 200)));
            const retake = vi.fn(async (t: CaptureTarget) => headRecords.find((item) => item.id === t.id) as CaptureRecord);
            const retakeBase = vi.fn(async (t: CaptureTarget) => record(recheckDir, t.id, 100));
            const manifest = await run(baseRecords, headRecords, retake, { dir: recheckDir, retake: retakeBase });
            expect(manifest.counts.changed).toBe(ids.length);
            expect(retake).toHaveBeenCalledTimes(MAX_RETAKEN_CAPTURES);
            expect(retakeBase).toHaveBeenCalledTimes(MAX_RETAKEN_CAPTURES);
        });
    });
});
